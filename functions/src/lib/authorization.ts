import { HttpsError, type CallableRequest } from 'firebase-functions/v2/https'
import { db } from './firebase.js'

export type StaffRole = 'ADMIN' | 'KITCHEN' | 'RECEPTION' | 'WAITER'

export interface StaffContext {
  uid: string
  restaurantId: string
  role: StaffRole
}

function isStaffRole(role: unknown): role is StaffRole {
  return role === 'ADMIN' || role === 'KITCHEN' || role === 'RECEPTION' || role === 'WAITER'
}

export async function requireStaff(
  request: CallableRequest<unknown>,
  allowedRoles: StaffRole[],
): Promise<StaffContext> {
  const uid = request.auth?.uid
  const role = request.auth?.token.role
  const restaurantId = request.auth?.token.restaurantId

  if (!uid) throw new HttpsError('unauthenticated', 'Sign in with a staff account.')
  if (!isStaffRole(role) || typeof restaurantId !== 'string' || !restaurantId) {
    throw new HttpsError('permission-denied', 'This account has no restaurant role.')
  }
  if (request.auth?.token.active === false) {
    throw new HttpsError('permission-denied', 'This staff account is inactive.')
  }
  if (!allowedRoles.includes(role)) {
    throw new HttpsError('permission-denied', 'Your role cannot perform this operation.')
  }
  const record = await db.collection('staff').doc(uid).get()
  const staffRecord = record.data()
  if (
    !record.exists ||
    staffRecord?.active !== true ||
    staffRecord.restaurantId !== restaurantId ||
    staffRecord.role !== role
  ) {
    throw new HttpsError('permission-denied', 'This staff account is inactive or its role has changed.')
  }

  return { uid, restaurantId, role }
}

export function validationError(message: string): never {
  throw new HttpsError('invalid-argument', message)
}
