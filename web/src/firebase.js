import { initializeApp } from 'firebase/app'
import { GoogleAuthProvider, getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

// Configuración pública web de Firebase (proyecto sombraoscura-esp)
export const FIREBASE_CONFIG = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyAGtlXw0p7x0yF97hS_5XWBwDxnwotZibk',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'sombraoscura-esp.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'sombraoscura-esp',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'sombraoscura-esp.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '995689350332',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:995689350332:web:f1bef9b60d3964e335bcb9',
}

export const isFirebaseConfigured = Boolean(
  FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.authDomain && FIREBASE_CONFIG.projectId && FIREBASE_CONFIG.appId
)

let app = null
let auth = null
let db = null
let googleProvider = null

if (isFirebaseConfigured) {
  app = initializeApp(FIREBASE_CONFIG)
  auth = getAuth(app)
  db = getFirestore(app)
  googleProvider = new GoogleAuthProvider()
  googleProvider.setCustomParameters({ prompt: 'select_account' })
}

export { app, auth, db, googleProvider }
