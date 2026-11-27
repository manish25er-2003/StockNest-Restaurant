import { createHash, randomBytes } from 'node:crypto'
import { FieldValue, Timestamp } from 'firebase-admin/firestore'
import { HttpsError, onCall } from 'firebase-functions/v2/https'
import { z } from 'zod'
import { db } from '../lib/firebase.js'

const guestSessionLifetimeMs = 12 * 60 * 60 * 1000
const trackingLifetimeMs = 7 * 24 * 60 * 60 * 1000

const orderInputSchema = z.object({
  guestSessionToken: z.string().min(20).max(200),
  idempotencyKey: z.string().uuid(),
  items: z.array(z.object({
    menuItemId: z.string().min(1).max(120),
    variantId: z.string().min(1).max(80).optional(),
    addonIds: z.array(z.string().min(1).max(80)).max(30),
    quantity: z.number().int().min(1).max(30),
    instructions: z.string().trim().max(300),
  }).strict()).min(1).max(40),
}).strict()

const serviceRequestSchema = z.object({
  guestSessionToken: z.string().min(20).max(200),
  requestType: z.enum(['call_waiter', 'request_bill']),
}).strict()

function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value)
  if (!result.success) {
    throw new HttpsError('invalid-argument', result.error.issues[0]?.message ?? 'Invalid request.')
  }
  return result.data
}

function hash(value: string) {
  return createHash('sha256').update(value).digest('hex')
}

function newToken() {
  return randomBytes(32).toString('base64url')
}

function publicOption(options: unknown, id: string | undefined) {
  if (!id) return undefined
  if (!Array.isArray(options)) return undefined
  const option = options.find(
    (candidate) =>
      typeof candidate === 'object' &&
      candidate !== null &&
      'id' in candidate &&
      candidate.id === id,
  )
  if (
    typeof option !== 'object' ||
    option === null ||
    !('name' in option) ||
    !('pricePaise' in option) ||
    typeof option.name !== 'string' ||
    typeof option.pricePaise !== 'number' ||
    !Number.isSafeInteger(option.pricePaise) ||
    option.pricePaise < 0
  ) {
    return undefined
  }
  return { id, name: option.name, pricePaise: option.pricePaise }
}

async function validateGuestSession(guestSessionToken: string) {
  const sessionId = hash(guestSessionToken)
  const sessionRef = db.collection('guestSessions').doc(sessionId)
  const snapshot = await sessionRef.get()
  const session = snapshot.data()
  if (
    !snapshot.exists ||
    session?.active !== true ||
    !(session.expiresAt instanceof Timestamp) ||
    session.expiresAt.toMillis() <= Date.now()
  ) {
    throw new HttpsError('permission-denied', 'This table session has expired. Please rescan the QR code.')
  }
  return { sessionId, sessionRef, session }
}

export const openGuestSession = onCall({ enforceAppCheck: true }, async (request) => {
  const input = z.object({ tableToken: z.string().min(20).max(200) }).strict().safeParse(request.data)
  if (!input.success) {
    throw new HttpsError('invalid-argument', 'A valid table QR token is required.')
  }

  const qrRef = db.collection('tableQrTokens').doc(hash(input.data.tableToken))
  const qrSnapshot = await qrRef.get()
  const qr = qrSnapshot.data()
  if (!qrSnapshot.exists || qr?.active !== true || typeof qr.tableId !== 'string') {
    throw new HttpsError('permission-denied', 'This table QR code is invalid or has been revoked.')
  }

  const [tableSnapshot, settingsSnapshot] = await Promise.all([
    db.collection('restaurantTables').doc(qr.tableId).get(),
    db.collection('restaurantSettings').doc(String(qr.restaurantId ?? '')).get(),
  ])
  const table = tableSnapshot.data()
  if (
    !tableSnapshot.exists ||
    table?.active !== true ||
    table?.restaurantId !== qr.restaurantId
  ) {
    throw new HttpsError('failed-precondition', 'This table is not currently accepting orders.')
  }

  const settings = settingsSnapshot.data() ?? {}
  const configuredTaxRate = Number(settings.taxRateBps ?? 0)
  const taxRateBps = Number.isSafeInteger(configuredTaxRate)
    ? Math.min(10_000, Math.max(0, configuredTaxRate))
    : 0
  const token = newToken()
  const expiresAt = Timestamp.fromMillis(Date.now() + guestSessionLifetimeMs)
  const sessionRef = db.collection('guestSessions').doc(hash(token))
  await sessionRef.create({
    restaurantId: qr.restaurantId,
    tableId: qr.tableId,
    tableLabel: String(table.tableLabel ?? ''),
    active: true,
    createdAt: FieldValue.serverTimestamp(),
    expiresAt,
  })

  return {
    guestSessionToken: token,
    restaurantId: String(qr.restaurantId),
    restaurantName: String(settings.restaurantName ?? 'Your restaurant'),
    ...(typeof settings.restaurantLogoUrl === 'string' && settings.restaurantLogoUrl
      ? { restaurantLogoUrl: settings.restaurantLogoUrl }
      : {}),
    tableId: String(qr.tableId),
    tableLabel: String(table.tableLabel ?? ''),
    currencyCode: 'INR',
    taxRateBps,
    expiresAt: expiresAt.toDate().toISOString(),
  }
})

export const placeGuestOrder = onCall({ enforceAppCheck: true }, async (request) => {
  const input = parse(orderInputSchema, request.data)
  const { sessionId, sessionRef } = await validateGuestSession(input.guestSessionToken)
  const trackingToken = newToken()
  const trackingTokenHash = hash(trackingToken)
  const trackingRef = db.collection('guestOrderTracking').doc(trackingTokenHash)
  const orderRef = db.collection('orders').doc()
  const idempotencyId = hash(`${sessionId}:${input.idempotencyKey}`)
  const idempotencyRef = db.collection('orderIdempotency').doc(idempotencyId)
  const trackingExpiresAt = Timestamp.fromMillis(Date.now() + trackingLifetimeMs)

  const result = await db.runTransaction(async (transaction) => {
    const [sessionSnapshot, idempotencySnapshot] = await Promise.all([
      transaction.get(sessionRef),
      transaction.get(idempotencyRef),
    ])
    const session = sessionSnapshot.data()
    if (
      !sessionSnapshot.exists ||
      session?.active !== true ||
      !(session.expiresAt instanceof Timestamp) ||
      session.expiresAt.toMillis() <= Date.now()
    ) {
      throw new HttpsError('permission-denied', 'This table session has expired. Please rescan the QR code.')
    }

    if (idempotencySnapshot.exists) {
      const existingOrderId = idempotencySnapshot.data()?.orderId
      if (typeof existingOrderId !== 'string') {
        throw new HttpsError('internal', 'The previous order request could not be recovered.')
      }
      const existingOrderRef = db.collection('orders').doc(existingOrderId)
      const existingOrderSnapshot = await transaction.get(existingOrderRef)
      const existingOrder = existingOrderSnapshot.data()
      if (!existingOrderSnapshot.exists || !existingOrder || existingOrder.restaurantId !== session.restaurantId) {
        throw new HttpsError('internal', 'The previous order record is unavailable.')
      }
      transaction.create(trackingRef, {
        orderId: existingOrderId,
        orderNumber: String(existingOrder.orderNumber ?? ''),
        tableLabel: String(existingOrder.tableLabel ?? ''),
        status: String(existingOrder.status ?? 'placed'),
        itemCount: Number(existingOrder.itemCount ?? 0),
        totalPaise: Number(existingOrder.totalPaise ?? 0),
        restaurantId: session.restaurantId,
        expiresAt: trackingExpiresAt,
        updatedAt: FieldValue.serverTimestamp(),
      })
      transaction.update(existingOrderRef, {
        trackingTokenHashes: FieldValue.arrayUnion(trackingTokenHash),
      })
      return {
        orderId: existingOrderId,
        orderNumber: String(existingOrder.orderNumber ?? ''),
        totalPaise: Number(existingOrder.totalPaise ?? 0),
      }
    }

    const restaurantId = String(session.restaurantId)
    const tableRef = db.collection('restaurantTables').doc(String(session.tableId))
    const settingsRef = db.collection('restaurantSettings').doc(restaurantId)
    const itemRefs = input.items.map((item) => db.collection('menuItems').doc(item.menuItemId))
    const categoryIds = new Set<string>()
    const [tableSnapshot, settingsSnapshot, ...itemSnapshots] = await transaction.getAll(
      tableRef,
      settingsRef,
      ...itemRefs,
    )
    if (!tableSnapshot.exists || tableSnapshot.data()?.active !== true) {
      throw new HttpsError('failed-precondition', 'This table is not currently accepting orders.')
    }
    const itemsById = new Map(
      itemSnapshots.map((snapshot) => [snapshot.id, snapshot.data() ?? {}]),
    )
    for (const item of input.items) {
      const record = itemsById.get(item.menuItemId)
      if (!record || typeof record.categoryId !== 'string') {
        throw new HttpsError('failed-precondition', 'A selected menu item is no longer available.')
      }
      categoryIds.add(record.categoryId)
    }
    const categoryRefs = [...categoryIds].map((id) => db.collection('menuCategories').doc(id))
    const categorySnapshots = await transaction.getAll(...categoryRefs)
    const categoriesById = new Map(
      categorySnapshots.map((snapshot) => [snapshot.id, snapshot.data() ?? {}]),
    )

    let subtotalPaise = 0
    let itemCount = 0
    const orderItems = input.items.map((inputItem) => {
      const menuItem = itemsById.get(inputItem.menuItemId)
      const category = menuItem ? categoriesById.get(String(menuItem.categoryId)) : undefined
      if (
        !menuItem ||
        menuItem.restaurantId !== restaurantId ||
        menuItem.available !== true ||
        menuItem.deletedAt != null ||
        !category ||
        category.restaurantId !== restaurantId ||
        category.active !== true ||
        category.deletedAt != null
      ) {
        throw new HttpsError('failed-precondition', 'A selected menu item is no longer available.')
      }
      if (!Number.isSafeInteger(menuItem.pricePaise) || Number(menuItem.pricePaise) < 0) {
        throw new HttpsError('failed-precondition', 'A selected menu item has an invalid price.')
      }

      const variant = publicOption(menuItem.variants, inputItem.variantId)
      if (inputItem.variantId && !variant) {
        throw new HttpsError('failed-precondition', 'A selected item option is no longer available.')
      }
      if (new Set(inputItem.addonIds).size !== inputItem.addonIds.length) {
        throw new HttpsError('invalid-argument', 'An add-on cannot be selected more than once.')
      }
      const addons = inputItem.addonIds.map((id) => publicOption(menuItem.addons, id))
      if (addons.some((addon) => !addon)) {
        throw new HttpsError('failed-precondition', 'A selected add-on is no longer available.')
      }
      const validAddons = addons.filter((addon) => addon !== undefined)
      const unitPricePaise =
        (variant?.pricePaise ?? Number(menuItem.pricePaise)) +
        validAddons.reduce((total, addon) => total + addon.pricePaise, 0)
      const lineTotalPaise = unitPricePaise * inputItem.quantity
      if (!Number.isSafeInteger(lineTotalPaise)) {
        throw new HttpsError('failed-precondition', 'The order total is too large.')
      }
      subtotalPaise += lineTotalPaise
      itemCount += inputItem.quantity
      return {
        id: randomBytes(12).toString('hex'),
        menuItemId: inputItem.menuItemId,
        name: String(menuItem.name ?? 'Menu item'),
        quantity: inputItem.quantity,
        unitPricePaise,
        ...(variant ? { variantName: variant.name } : {}),
        addonNames: validAddons.map((addon) => addon.name),
        instructions: inputItem.instructions,
        status: 'placed',
      }
    })

    const settings = settingsSnapshot.data() ?? {}
    const taxRateBps = Number.isSafeInteger(settings.taxRateBps)
      ? Math.min(10_000, Math.max(0, Number(settings.taxRateBps)))
      : 0
    const taxPaise = Math.round((subtotalPaise * taxRateBps) / 10_000)
    const totalPaise = subtotalPaise + taxPaise
    if (!Number.isSafeInteger(totalPaise) || totalPaise < 0) {
      throw new HttpsError('failed-precondition', 'The order total is invalid.')
    }
    const orderNumber = `RT-${new Date().toISOString().slice(5, 10).replace('-', '')}-${orderRef.id.slice(0, 5).toUpperCase()}`
    const sharedOrderData = {
      restaurantId,
      tableId: String(session.tableId),
      tableLabel: String(session.tableLabel ?? ''),
      orderNumber,
      status: 'placed',
      subtotalPaise,
      taxRateBps,
      taxPaise,
      totalPaise,
      itemCount,
      items: orderItems,
      trackingTokenHashes: [trackingTokenHash],
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    }

    transaction.create(orderRef, sharedOrderData)
    transaction.create(idempotencyRef, {
      restaurantId,
      orderId: orderRef.id,
      createdAt: FieldValue.serverTimestamp(),
    })
    transaction.create(trackingRef, {
      orderId: orderRef.id,
      orderNumber,
      tableLabel: String(session.tableLabel ?? ''),
      status: 'placed',
      itemCount,
      totalPaise,
      restaurantId,
      expiresAt: trackingExpiresAt,
      updatedAt: FieldValue.serverTimestamp(),
    })
    return { orderId: orderRef.id, orderNumber, totalPaise }
  })

  return { ...result, trackingToken }
})

export const createServiceRequest = onCall({ enforceAppCheck: true }, async (request) => {
  const input = parse(serviceRequestSchema, request.data)
  const { sessionRef } = await validateGuestSession(input.guestSessionToken)
  const requestRef = db.collection('serviceRequests').doc()

  const requestId = await db.runTransaction(async (transaction) => {
    const sessionSnapshot = await transaction.get(sessionRef)
    const session = sessionSnapshot.data()
    if (
      !sessionSnapshot.exists ||
      session?.active !== true ||
      !(session.expiresAt instanceof Timestamp) ||
      session.expiresAt.toMillis() <= Date.now()
    ) {
      throw new HttpsError('permission-denied', 'This table session has expired. Please rescan the QR code.')
    }

    const existingQuery = db
      .collection('serviceRequests')
      .where('restaurantId', '==', session.restaurantId)
      .where('tableId', '==', session.tableId)
      .where('requestType', '==', input.requestType)
      .where('status', 'in', ['open', 'accepted', 'in_progress'])
      .limit(1)
    const existing = await transaction.get(existingQuery)
    if (!existing.empty) return existing.docs[0].id

    transaction.create(requestRef, {
      restaurantId: session.restaurantId,
      tableId: session.tableId,
      tableLabel: session.tableLabel,
      requestType: input.requestType,
      status: 'open',
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })
    return requestRef.id
  })

  return { requestId }
})
