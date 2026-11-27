import { getApps, initializeApp } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'

export function createFirebaseClient(config, appName = '[DEFAULT]') {
  if (!config.apiKey || !config.projectId || !config.appId) {
    throw new Error('Firebase web configuration is incomplete.')
  }

  const app =
    getApps().find((candidate) => candidate.name === appName) ??
    initializeApp(config, appName === '[DEFAULT]' ? undefined : appName)

  return {
    app,
    db: getFirestore(app),
  }
}
