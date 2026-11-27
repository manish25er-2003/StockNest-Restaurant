import { randomBytes } from 'node:crypto'
import { getAuth } from 'firebase-admin/auth'
import { FieldValue } from 'firebase-admin/firestore'
import { HttpsError, onCall } from 'firebase-functions/v2/https'
import { z } from 'zod'
import { requireStaff } from '../lib/authorization.js'
import { db } from '../lib/firebase.js'

const staffRoleSchema = z.enum(['ADMIN', 'KITCHEN', 'RECEPTION', 'WAITER'])

function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value)
  if (!result.success) {
    throw new HttpsError('invalid-argument', result.error.issues[0]?.message ?? 'Invalid request.')
  }
  return result.data
}

export const inviteStaff = onCall({ enforceAppCheck: true }, async (request) => {
  const staff = await requireStaff(request, ['ADMIN'])
  const input = parse(
    z.object({
      email: z.string().trim().email().max(254),
      displayName: z.string().trim().min(1).max(100),
      role: staffRoleSchema,
    }).strict(),
    request.data,
  )

  const auth = getAuth()
  let user: Awaited<ReturnType<typeof auth.getUser>>
  let isNewUser = false
  try {
    user = await auth.getUserByEmail(input.email)
  } catch (error) {
    if (
      typeof error !== 'object' ||
      error === null ||
      !('code' in error) ||
      error.code !== 'auth/user-not-found'
    ) {
      throw error
    }
    user = await auth.createUser({
      email: input.email,
      displayName: input.displayName,
      password: randomBytes(32).toString('base64url'),
      emailVerified: false,
    })
    isNewUser = true
  }

  const existingRestaurantId = user.customClaims?.restaurantId
  if (typeof existingRestaurantId === 'string' && existingRestaurantId !== staff.restaurantId) {
    if (isNewUser) await auth.deleteUser(user.uid)
    throw new HttpsError('failed-precondition', 'This account is already assigned to another restaurant.')
  }
  if (user.uid === staff.uid && input.role !== 'ADMIN') {
    throw new HttpsError('failed-precondition', 'You cannot remove your own administrator access.')
  }
  const existingStaff = await db.collection('staff').doc(user.uid).get()
  if (existingStaff.exists) {
    if (existingStaff.data()?.restaurantId !== staff.restaurantId) {
      throw new HttpsError('failed-precondition', 'This account is already assigned to another restaurant.')
    }
    throw new HttpsError('already-exists', 'This person already has staff access. Change their role in the staff list.')
  }

  await auth.setCustomUserClaims(user.uid, {
    ...user.customClaims,
    role: input.role,
    restaurantId: staff.restaurantId,
    active: true,
  })
  await auth.updateUser(user.uid, { disabled: false })
  await db.collection('staff').doc(user.uid).set(
    {
      uid: user.uid,
      restaurantId: staff.restaurantId,
      email: input.email,
      displayName: input.displayName,
      role: input.role,
      active: true,
      updatedAt: FieldValue.serverTimestamp(),
      ...(isNewUser
        ? { createdAt: FieldValue.serverTimestamp(), createdBy: staff.uid }
        : {}),
    },
    { merge: true },
  )
  const inviteLink = isNewUser ? await auth.generatePasswordResetLink(input.email) : undefined

  await db.collection('staffEvents').add({
    restaurantId: staff.restaurantId,
    targetUid: user.uid,
    action: 'invite_or_update',
    role: input.role,
    actorUid: staff.uid,
    createdAt: FieldValue.serverTimestamp(),
  })

  return { uid: user.uid, ...(inviteLink ? { inviteLink } : {}) }
})

export const setStaffRole = onCall({ enforceAppCheck: true }, async (request) => {
  const staff = await requireStaff(request, ['ADMIN'])
  const input = parse(
    z.object({ uid: z.string().min(1).max(128), role: staffRoleSchema }).strict(),
    request.data,
  )
  if (input.uid === staff.uid && input.role !== 'ADMIN') {
    throw new HttpsError('failed-precondition', 'You cannot remove your own administrator access.')
  }
  const staffRef = db.collection('staff').doc(input.uid)
  const previousRole = await db.runTransaction(async (transaction) => {
    const record = await transaction.get(staffRef)
    const data = record.data()
    if (!record.exists || data?.restaurantId !== staff.restaurantId || data.active !== true) {
      throw new HttpsError('not-found', 'Active staff member not found.')
    }
    if (data.role === 'ADMIN' && input.role !== 'ADMIN') {
      const activeAdmins = await transaction.get(
        db.collection('staff')
          .where('restaurantId', '==', staff.restaurantId)
          .where('role', '==', 'ADMIN')
          .where('active', '==', true),
      )
      if (activeAdmins.size <= 1) {
        throw new HttpsError('failed-precondition', 'The restaurant must keep at least one active administrator.')
      }
    }
    transaction.update(staffRef, {
      role: input.role,
      updatedAt: FieldValue.serverTimestamp(),
      updatedBy: staff.uid,
    })
    return String(data.role)
  })

  const auth = getAuth()
  const user = await auth.getUser(input.uid)
  try {
    await auth.setCustomUserClaims(input.uid, {
      ...user.customClaims,
      role: input.role,
      restaurantId: staff.restaurantId,
      active: true,
    })
  } catch (error) {
    await staffRef.update({ role: previousRole, updatedAt: FieldValue.serverTimestamp() })
    throw error
  }
  await db.collection('staffEvents').add({
    restaurantId: staff.restaurantId,
    targetUid: input.uid,
    action: 'role_changed',
    role: input.role,
    actorUid: staff.uid,
    createdAt: FieldValue.serverTimestamp(),
  })
  return { uid: input.uid, role: input.role }
})

export const setStaffActive = onCall({ enforceAppCheck: true }, async (request) => {
  const staff = await requireStaff(request, ['ADMIN'])
  const input = parse(
    z.object({ uid: z.string().min(1).max(128), active: z.boolean() }).strict(),
    request.data,
  )
  if (input.uid === staff.uid && !input.active) {
    throw new HttpsError('failed-precondition', 'You cannot pause your own account.')
  }

  const staffRef = db.collection('staff').doc(input.uid)
  const recordData = await db.runTransaction(async (transaction) => {
    const record = await transaction.get(staffRef)
    const data = record.data()
    if (!record.exists || data?.restaurantId !== staff.restaurantId) {
      throw new HttpsError('not-found', 'Staff member not found.')
    }
    if (data.active === input.active) return { role: String(data.role), changed: false }
    if (data.role === 'ADMIN' && !input.active) {
      const activeAdmins = await transaction.get(
        db.collection('staff')
          .where('restaurantId', '==', staff.restaurantId)
          .where('role', '==', 'ADMIN')
          .where('active', '==', true),
      )
      if (activeAdmins.size <= 1) {
        throw new HttpsError('failed-precondition', 'The restaurant must keep at least one active administrator.')
      }
    }
    transaction.update(staffRef, {
      active: input.active,
      updatedAt: FieldValue.serverTimestamp(),
      updatedBy: staff.uid,
    })
    return { role: String(data.role), changed: true }
  })
  if (!recordData.changed) return { uid: input.uid, active: input.active }

  const auth = getAuth()
  const user = await auth.getUser(input.uid)
  try {
    await auth.updateUser(input.uid, { disabled: !input.active })
    await auth.setCustomUserClaims(input.uid, {
      ...user.customClaims,
      role: recordData.role,
      restaurantId: staff.restaurantId,
      active: input.active,
    })
  } catch (error) {
    await staffRef.update({ active: !input.active, updatedAt: FieldValue.serverTimestamp() })
    throw error
  }
  await db.collection('staffEvents').add({
    restaurantId: staff.restaurantId,
    targetUid: input.uid,
    action: input.active ? 'access_restored' : 'access_paused',
    actorUid: staff.uid,
    createdAt: FieldValue.serverTimestamp(),
  })
  return { uid: input.uid, active: input.active }
})

export const updateRestaurantSettings = onCall({ enforceAppCheck: true }, async (request) => {
  const staff = await requireStaff(request, ['ADMIN'])
  const input = parse(
    z.object({
      restaurantName: z.string().trim().min(1).max(120),
      address: z.string().trim().max(500),
      supportPhone: z.string().trim().max(30),
      welcomeMessage: z.string().trim().max(300),
      taxRateBps: z.number().int().min(0).max(10_000),
    }).strict(),
    request.data,
  )
  await db.collection('restaurantSettings').doc(staff.restaurantId).set(
    {
      restaurantId: staff.restaurantId,
      ...input,
      updatedAt: FieldValue.serverTimestamp(),
      updatedBy: staff.uid,
    },
    { merge: true },
  )
  return { restaurantId: staff.restaurantId }
})
