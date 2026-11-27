import { applicationDefault, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'

const [projectId, uid, restaurantId] = process.argv.slice(2)

if (!projectId || !uid || !restaurantId) {
  console.error('Usage: node scripts/bootstrap-admin.mjs <project-id> <auth-user-uid> <restaurant-id>')
  process.exitCode = 1
} else {
  const app = initializeApp({
    credential: applicationDefault(),
    projectId,
  })
  const auth = getAuth(app)
  const db = getFirestore(app)
  const user = await auth.getUser(uid)

  if (
    typeof user.customClaims?.restaurantId === 'string' &&
    user.customClaims.restaurantId !== restaurantId
  ) {
    throw new Error('This account is already assigned to another restaurant.')
  }

  await auth.setCustomUserClaims(uid, {
    ...user.customClaims,
    role: 'ADMIN',
    restaurantId,
    active: true,
  })
  await auth.updateUser(uid, { disabled: false })
  await db.collection('staff').doc(uid).set(
    {
      uid,
      restaurantId,
      email: user.email ?? '',
      displayName: user.displayName ?? '',
      role: 'ADMIN',
      active: true,
      updatedAt: FieldValue.serverTimestamp(),
      createdAt: FieldValue.serverTimestamp(),
    },
    { merge: true },
  )

  const settingsRef = db.collection('restaurantSettings').doc(restaurantId)
  const settingsSnapshot = await settingsRef.get()
  if (!settingsSnapshot.exists) {
    await settingsRef.set({
      restaurantId,
      restaurantName: 'Your restaurant',
      address: '',
      supportPhone: '',
      welcomeMessage: '',
      currencyCode: 'INR',
      taxRateBps: 0,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })
  }

  console.log(`Bootstrapped administrator ${uid} for restaurant ${restaurantId}.`)
}
