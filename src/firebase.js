// Configuración de Firebase.
// Si no hay variables de entorno (archivo .env), la app arranca en MODO DEMO
// guardando los datos en el navegador (localStorage), sin necesidad de Firebase.
import { initializeApp } from 'firebase/app'
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore'
import { getAuth } from 'firebase/auth'

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId)

let firestore = null
let auth = null

if (isFirebaseConfigured) {
  const app = initializeApp(firebaseConfig)
  // Caché local persistente: la app sigue funcionando con mala cobertura
  // (pista, gimnasio) y sincroniza cuando vuelve la conexión.
  firestore = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  })
  auth = getAuth(app)
}

export { firestore, auth }
