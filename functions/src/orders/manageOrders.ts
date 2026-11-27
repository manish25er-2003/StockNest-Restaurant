import { createHash } from 'node:crypto'
import { FieldValue } from 'firebase-admin/firestore'
import { HttpsError, onCall } from 'firebase-functions/v2/https'
import { z } from 'zod'
import { requireStaff } from '../lib/authorization.js'
import { db } from '../lib/firebase.js'

const orderStatusSchema = z.enum(['accepted', 'preparing', 'ready', 'collected', 'completed'])
const paymentMethodSchema = z.enum(['cash', 'card', 'upi'])
const nextOrderStatus: Record<string, string> = {
  placed: 'accepted',
  accepted: 'preparing',
  preparing: 'ready',
  ready: 'collected',
  collected: 'completed',
}

function hash(value: string) {
  return createHash('sha256').update(value).digest('hex')
}

function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value)
  if (!result.success) {
    throw new HttpsError('invalid-argument', result.error.issues[0]?.message ?? 'Invalid request.')
  }
  return result.data
}

export const updateOrderStatus = onCall({ enforceAppCheck: true }, async (request) => {
  const staff = await requireStaff(request, ['ADMIN', 'KITCHEN', 'RECEPTION'])
  const input = parse(
    z.object({ orderId: z.string().min(1).max(120), status: orderStatusSchema }).strict(),
    request.data,
  )

  if (
    (['accepted', 'preparing', 'ready'].includes(input.status) && !['ADMIN', 'KITCHEN'].includes(staff.role)) ||
    (['collected', 'completed'].includes(input.status) && !['ADMIN', 'RECEPTION'].includes(staff.role))
  ) {
    throw new HttpsError('permission-denied', 'Your role cannot perform this order transition.')
  }

  const orderRef = db.collection('orders').doc(input.orderId)
  const eventRef = db.collection('orderEvents').doc()
  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(orderRef)
    const order = snapshot.data()
    if (!snapshot.exists || order?.restaurantId !== staff.restaurantId) {
      throw new HttpsError('not-found', 'Order not found.')
    }
    if (order.status === input.status) return
    if (nextOrderStatus[order.status] !== input.status) {
      throw new HttpsError('failed-precondition', 'This order cannot move to the requested status.')
    }

    const trackingHashes = Array.isArray(order.trackingTokenHashes)
      ? order.trackingTokenHashes.filter((hash: unknown): hash is string => typeof hash === 'string')
      : typeof order.trackingTokenHash === 'string'
        ? [order.trackingTokenHash]
        : []
    const trackingRefs = trackingHashes.map((hash: string) =>
      db.collection('guestOrderTracking').doc(hash),
    )
    const trackingSnapshots = trackingRefs.length
      ? await transaction.getAll(...trackingRefs)
      : []
    transaction.update(orderRef, {
      status: input.status,
      updatedAt: FieldValue.serverTimestamp(),
    })
    trackingRefs.forEach((trackingRef, index) => {
      if (trackingSnapshots[index]?.exists) {
        transaction.update(trackingRef, {
          status: input.status,
          updatedAt: FieldValue.serverTimestamp(),
        })
      }
    })
    transaction.create(eventRef, {
      restaurantId: staff.restaurantId,
      orderId: orderRef.id,
      status: input.status,
      actorUid: staff.uid,
      actorRole: staff.role,
      createdAt: FieldValue.serverTimestamp(),
    })
  })

  return { orderId: orderRef.id, status: input.status }
})

export const updateOrderItemStatus = onCall({ enforceAppCheck: true }, async (request) => {
  const staff = await requireStaff(request, ['ADMIN', 'KITCHEN'])
  const input = parse(
    z.object({
      orderId: z.string().min(1).max(120),
      orderItemId: z.string().min(1).max(80),
      status: z.literal('ready'),
    }).strict(),
    request.data,
  )
  const orderRef = db.collection('orders').doc(input.orderId)
  const eventRef = db.collection('orderEvents').doc()

  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(orderRef)
    const order = snapshot.data()
    if (!snapshot.exists || order?.restaurantId !== staff.restaurantId) {
      throw new HttpsError('not-found', 'Order not found.')
    }
    if (order.status !== 'preparing' && order.status !== 'ready') {
      throw new HttpsError('failed-precondition', 'Only dishes in an active preparation order can be updated.')
    }
    if (!Array.isArray(order.items)) {
      throw new HttpsError('failed-precondition', 'This order has no item details.')
    }
    const selectedItem = order.items.find(
      (item: unknown) =>
        typeof item === 'object' &&
        item !== null &&
        'id' in item &&
        item.id === input.orderItemId,
    )
    if (!selectedItem) throw new HttpsError('not-found', 'Order item not found.')
    if (selectedItem.status === input.status) return

    const items = order.items.map((item: Record<string, unknown>) =>
      item.id === input.orderItemId ? { ...item, status: input.status } : item,
    )
    const allReady = items.every((item: Record<string, unknown>) => item.status === 'ready')
    const nextStatus = allReady ? 'ready' : order.status
    const trackingHashes = Array.isArray(order.trackingTokenHashes)
      ? order.trackingTokenHashes.filter((hash: unknown): hash is string => typeof hash === 'string')
      : typeof order.trackingTokenHash === 'string'
        ? [order.trackingTokenHash]
        : []
    const trackingRefs =
      nextStatus !== order.status
        ? trackingHashes.map((hash: string) => db.collection('guestOrderTracking').doc(hash))
        : []
    const trackingSnapshots = trackingRefs.length
      ? await transaction.getAll(...trackingRefs)
      : []

    transaction.update(orderRef, {
      items,
      status: nextStatus,
      updatedAt: FieldValue.serverTimestamp(),
    })
    trackingRefs.forEach((trackingRef, index) => {
      if (trackingSnapshots[index]?.exists) {
        transaction.update(trackingRef, {
          status: nextStatus,
          updatedAt: FieldValue.serverTimestamp(),
        })
      }
    })
    transaction.create(eventRef, {
      restaurantId: staff.restaurantId,
      orderId: orderRef.id,
      orderItemId: input.orderItemId,
      status: input.status,
      actorUid: staff.uid,
      actorRole: staff.role,
      createdAt: FieldValue.serverTimestamp(),
    })
  })

  return { orderId: orderRef.id, orderItemId: input.orderItemId }
})

export const generateBill = onCall({ enforceAppCheck: true }, async (request) => {
  const staff = await requireStaff(request, ['ADMIN', 'RECEPTION'])
  const input = parse(
    z.object({ orderId: z.string().min(1).max(120) }).strict(),
    request.data,
  )
  const orderSnapshot = await db.collection('orders').doc(input.orderId).get()
  const order = orderSnapshot.data()
  if (!orderSnapshot.exists || order?.restaurantId !== staff.restaurantId) {
    throw new HttpsError('not-found', 'Order not found.')
  }
  if (!['ready', 'collected', 'completed'].includes(String(order.status))) {
    throw new HttpsError('failed-precondition', 'A bill can only be generated for a ready or collected order.')
  }
  const payments = await db
    .collection('payments')
    .where('restaurantId', '==', staff.restaurantId)
    .where('orderId', '==', input.orderId)
    .where('status', '==', 'succeeded')
    .get()
  const paidPaise = payments.docs.reduce(
    (total, payment) => total + Number(payment.data().amountPaise ?? 0),
    0,
  )
  return {
    orderId: input.orderId,
    billNumber: String(order.orderNumber ?? input.orderId.slice(0, 7)),
    totalPaise: Math.max(0, Number(order.totalPaise ?? 0) - paidPaise),
  }
})

export const recordPayment = onCall({ enforceAppCheck: true }, async (request) => {
  const staff = await requireStaff(request, ['ADMIN', 'RECEPTION'])
  const input = parse(
    z.object({
      orderId: z.string().min(1).max(120),
      paymentMethod: paymentMethodSchema,
      idempotencyKey: z.string().uuid(),
    }).strict(),
    request.data,
  )
  const paymentId = hash(`${staff.restaurantId}:${input.orderId}:${input.idempotencyKey}`)
  const paymentRef = db.collection('payments').doc(paymentId)
  const orderRef = db.collection('orders').doc(input.orderId)

  const result = await db.runTransaction(async (transaction) => {
    const [orderSnapshot, paymentSnapshot] = await Promise.all([
      transaction.get(orderRef),
      transaction.get(paymentRef),
    ])
    const order = orderSnapshot.data()
    if (!orderSnapshot.exists || order?.restaurantId !== staff.restaurantId) {
      throw new HttpsError('not-found', 'Order not found.')
    }
    if (paymentSnapshot.exists) {
      if (paymentSnapshot.data()?.paymentMethod !== input.paymentMethod) {
        throw new HttpsError(
          'already-exists',
          'This payment request was already recorded with a different payment method.',
        )
      }
      return {
        paymentId,
        amountPaise: Number(paymentSnapshot.data()?.amountPaise ?? 0),
      }
    }
    if (!['ready', 'collected', 'completed'].includes(String(order.status))) {
      throw new HttpsError('failed-precondition', 'Payment can only be recorded for a ready or collected order.')
    }

    const successfulPaymentsQuery = db
      .collection('payments')
      .where('restaurantId', '==', staff.restaurantId)
      .where('orderId', '==', input.orderId)
      .where('status', '==', 'succeeded')
    const paymentsSnapshot = await transaction.get(successfulPaymentsQuery)
    const paidPaise = paymentsSnapshot.docs.reduce(
      (total, payment) => total + Number(payment.data().amountPaise ?? 0),
      0,
    )
    const totalPaise = Number(order.totalPaise ?? 0)
    const outstandingPaise = totalPaise - paidPaise
    if (!Number.isSafeInteger(outstandingPaise) || outstandingPaise <= 0) {
      throw new HttpsError('failed-precondition', 'This order has no outstanding balance.')
    }

    transaction.create(paymentRef, {
      restaurantId: staff.restaurantId,
      orderId: orderRef.id,
      orderNumber: String(order.orderNumber ?? ''),
      amountPaise: outstandingPaise,
      paymentMethod: input.paymentMethod,
      status: 'succeeded',
      recordedBy: staff.uid,
      createdAt: FieldValue.serverTimestamp(),
    })
    transaction.create(db.collection('paymentEvents').doc(), {
      restaurantId: staff.restaurantId,
      orderId: orderRef.id,
      paymentId,
      amountPaise: outstandingPaise,
      actorUid: staff.uid,
      createdAt: FieldValue.serverTimestamp(),
    })
    return { paymentId, amountPaise: outstandingPaise }
  })

  return result
})

export const updateServiceRequest = onCall({ enforceAppCheck: true }, async (request) => {
  const staff = await requireStaff(request, ['ADMIN', 'WAITER', 'RECEPTION'])
  const input = parse(
    z.object({
      requestId: z.string().min(1).max(120),
      status: z.enum(['accepted', 'in_progress', 'completed']),
      assignedTo: z.string().min(1).max(128).optional(),
    }).strict(),
    request.data,
  )
  const requestRef = db.collection('serviceRequests').doc(input.requestId)
  const assignedRef = input.assignedTo
    ? db.collection('staff').doc(input.assignedTo)
    : undefined

  await db.runTransaction(async (transaction) => {
    const requestSnapshot = await transaction.get(requestRef)
    const current = requestSnapshot.data()
    const assignedSnapshot = assignedRef
      ? await transaction.get(assignedRef)
      : undefined
    const assignedData = assignedSnapshot?.data()
    if (!requestSnapshot.exists || current?.restaurantId !== staff.restaurantId) {
      throw new HttpsError('not-found', 'Service request not found.')
    }
    if (
      input.status === 'completed' &&
      current.requestType === 'request_bill' &&
      !['ADMIN', 'RECEPTION'].includes(staff.role)
    ) {
      throw new HttpsError('permission-denied', 'Only reception can close a bill request.')
    }
    const validTransition =
      current.status === input.status ||
      (current.status === 'open' && input.status === 'accepted') ||
      (current.status === 'accepted' && ['in_progress', 'completed'].includes(input.status)) ||
      (current.status === 'in_progress' && input.status === 'completed') ||
      (current.status === 'open' &&
        input.status === 'completed' &&
        current.requestType === 'request_bill' &&
        ['ADMIN', 'RECEPTION'].includes(staff.role))
    if (!validTransition) {
      throw new HttpsError('failed-precondition', 'This service request cannot move to the requested status.')
    }
    if (
      input.assignedTo &&
      (!assignedSnapshot?.exists ||
        assignedData?.restaurantId !== staff.restaurantId ||
        assignedData.active !== true ||
        !['WAITER', 'RECEPTION', 'ADMIN'].includes(String(assignedData.role)))
    ) {
      throw new HttpsError('failed-precondition', 'Choose an active staff member from this restaurant.')
    }

    transaction.update(requestRef, {
      status: input.status,
      ...(input.assignedTo ? { assignedTo: input.assignedTo } : {}),
      updatedAt: FieldValue.serverTimestamp(),
      lastUpdatedBy: staff.uid,
    })
  })
  return { requestId: requestRef.id, status: input.status, assignedTo: input.assignedTo }
})
