import { createHash, randomBytes } from 'node:crypto'
import { FieldValue } from 'firebase-admin/firestore'
import { defineString } from 'firebase-functions/params'
import { HttpsError, onCall } from 'firebase-functions/v2/https'
import { z } from 'zod'
import { requireStaff, validationError } from '../lib/authorization.js'
import { db } from '../lib/firebase.js'

const customerAppUrl = defineString('CUSTOMER_APP_URL', { default: '' })
const tableSchema = z.object({
  id: z.string().min(1).max(120).optional(),
  tableLabel: z.string().trim().min(1).max(40),
  capacity: z.number().int().min(1).max(40),
  active: z.boolean(),
}).strict()

function parseTable(value: unknown) {
  const result = tableSchema.safeParse(value)
  if (!result.success) validationError(result.error.issues[0]?.message ?? 'Invalid table details.')
  return result.data
}

function secureToken() {
  return randomBytes(32).toString('base64url')
}

function tokenHash(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

export const saveRestaurantTable = onCall({ enforceAppCheck: true }, async (request) => {
  const staff = await requireStaff(request, ['ADMIN'])
  const input = parseTable(request.data)
  const tables = db.collection('restaurantTables')
  const ref = input.id ? tables.doc(input.id) : tables.doc()
  const now = FieldValue.serverTimestamp()

  await db.runTransaction(async (transaction) => {
    const current = input.id ? await transaction.get(ref) : null
    if (input.id && (!current?.exists || current.data()?.restaurantId !== staff.restaurantId)) {
      throw new HttpsError('not-found', 'Table not found.')
    }

    const duplicateQuery = tables
      .where('restaurantId', '==', staff.restaurantId)
      .where('normalizedLabel', '==', input.tableLabel.toLocaleLowerCase())
      .where('deletedAt', '==', null)
    const matches = await transaction.get(duplicateQuery)
    if (matches.docs.some((document) => document.id !== ref.id)) {
      throw new HttpsError('already-exists', 'A table with that label already exists.')
    }

    transaction.set(
      ref,
      {
        restaurantId: staff.restaurantId,
        tableLabel: input.tableLabel,
        normalizedLabel: input.tableLabel.toLocaleLowerCase(),
        capacity: input.capacity,
        active: input.active,
        deletedAt: null,
        updatedAt: now,
        ...(current?.exists ? {} : { createdAt: now }),
      },
      { merge: true },
    )
  })
  return { id: ref.id }
})

export const deleteRestaurantTable = onCall({ enforceAppCheck: true }, async (request) => {
  const staff = await requireStaff(request, ['ADMIN'])
  const id = z.string().min(1).max(120).safeParse(request.data?.id)
  if (!id.success) validationError('A table ID is required.')

  const tableRef = db.collection('restaurantTables').doc(id.data)
  const table = await tableRef.get()
  if (!table.exists || table.data()?.restaurantId !== staff.restaurantId) {
    throw new HttpsError('not-found', 'Table not found.')
  }

  const activeOrders = await db
    .collection('orders')
    .where('restaurantId', '==', staff.restaurantId)
    .where('tableId', '==', id.data)
    .where('status', 'not-in', ['completed', 'collected', 'cancelled'])
    .limit(1)
    .get()
  if (!activeOrders.empty) {
    throw new HttpsError('failed-precondition', 'This table has active orders and cannot be removed.')
  }

  const tokens = await db
    .collection('tableQrTokens')
    .where('restaurantId', '==', staff.restaurantId)
    .where('tableId', '==', id.data)
    .where('active', '==', true)
    .get()
  const batch = db.batch()
  batch.update(tableRef, {
    active: false,
    deletedAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  })
  tokens.docs.forEach((token) =>
    batch.update(token.ref, {
      active: false,
      revokedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    }),
  )
  await batch.commit()
  return { id: tableRef.id }
})

export const generateTableQr = onCall({ enforceAppCheck: true }, async (request) => {
  const staff = await requireStaff(request, ['ADMIN'])
  const id = z.string().min(1).max(120).safeParse(request.data?.tableId)
  if (!id.success) validationError('A table ID is required.')

  const tableRef = db.collection('restaurantTables').doc(id.data)
  const table = await tableRef.get()
  if (!table.exists || table.data()?.restaurantId !== staff.restaurantId || table.data()?.active !== true) {
    throw new HttpsError('failed-precondition', 'Choose an active table in this restaurant.')
  }

  const baseUrl = customerAppUrl.value()
  if (!baseUrl) {
    throw new HttpsError('failed-precondition', 'Set CUSTOMER_APP_URL in the Functions environment before generating QR codes.')
  }
  let menuUrl: URL
  try {
    menuUrl = new URL('/', baseUrl)
  } catch {
    throw new HttpsError('failed-precondition', 'CUSTOMER_APP_URL must be a valid absolute URL.')
  }
  if (!['https:', 'http:'].includes(menuUrl.protocol)) {
    throw new HttpsError('failed-precondition', 'CUSTOMER_APP_URL must use HTTP or HTTPS.')
  }

  const token = secureToken()
  const hashedToken = tokenHash(token)
  const tokens = db.collection('tableQrTokens')
  const currentTokens = await tokens
    .where('restaurantId', '==', staff.restaurantId)
    .where('tableId', '==', id.data)
    .where('active', '==', true)
    .get()
  const batch = db.batch()
  currentTokens.docs.forEach((existing) =>
    batch.update(existing.ref, {
      active: false,
      revokedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    }),
  )
  batch.create(tokens.doc(hashedToken), {
    restaurantId: staff.restaurantId,
    tableId: id.data,
    tokenHash: hashedToken,
    tokenVersion: 1,
    active: true,
    createdBy: staff.uid,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  })
  await batch.commit()

  menuUrl.pathname = `/menu/${token}`

  return {
    tableId: id.data,
    tableLabel: String(table.data()?.tableLabel ?? ''),
    qrTokenId: hashedToken,
    menuUrl: menuUrl.toString(),
  }
})
