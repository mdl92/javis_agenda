// Acceso a la app para jugadores y clientes.
//
// Firebase no deja crear usuarios desde el navegador sin cerrar la sesión de
// quien los crea, así que se usa una segunda instancia de Firebase solo para el
// alta: se crea el usuario con una contraseña aleatoria, se cierra esa sesión
// auxiliar y se envía al jugador un correo para que elija su propia contraseña.
// Todo funciona con el plan gratuito (Spark), sin Cloud Functions.

import { initializeApp, getApps } from 'firebase/app'
import {
  initializeAuth,
  inMemoryPersistence,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
} from 'firebase/auth'
import { doc, setDoc, deleteDoc } from 'firebase/firestore'
import { auth, firestore, firebaseConfig } from '../firebase'
import { COL, isDemo, create, update, remove } from './db'

let secondaryAuth = null
function getSecondaryAuth() {
  if (secondaryAuth) return secondaryAuth
  const app = getApps().find((a) => a.name === 'altas') || initializeApp(firebaseConfig, 'altas')
  // En memoria: la sesión auxiliar nunca se guarda en el navegador
  secondaryAuth = initializeAuth(app, { persistence: inMemoryPersistence })
  return secondaryAuth
}

function randomPassword() {
  const bytes = crypto.getRandomValues(new Uint8Array(24))
  return Array.from(bytes, (b) => b.toString(36).padStart(2, '0')).join('')
}

const ERRORS = {
  'auth/email-already-in-use': 'Ya existe una cuenta con ese email.',
  'auth/invalid-email': 'El email no es válido.',
  'auth/network-request-failed': 'No hay conexión. Inténtalo de nuevo cuando vuelvas a tener internet.',
  'auth/operation-not-allowed': 'El acceso con email y contraseña no está activado en Firebase.',
  'permission-denied': 'Tu cuenta no tiene permiso para hacer esto.',
}
export const accountError = (err) => ERRORS[err?.code] || `No se ha podido completar (${err?.code || err?.message}).`

// Da acceso a la app a una ficha (jugador o cliente): crea la cuenta, la une a la
// ficha y envía el correo para elegir contraseña. Devuelve el UID de la cuenta.
export async function grantAccess(client, email, createdBy) {
  const profile = { name: client.name, email, role: 'jugador', clientId: client.id, createdBy, createdAt: Date.now() }
  let uid
  if (isDemo) {
    uid = await create(COL.users, profile)
  } else {
    const sec = getSecondaryAuth()
    const { user } = await createUserWithEmailAndPassword(sec, email, randomPassword())
    uid = user.uid
    try {
      await setDoc(doc(firestore, COL.users, uid), profile)
    } finally {
      await signOut(sec)
    }
    await sendPasswordResetEmail(auth, email)
  }
  await update(COL.clients, client.id, { accountUid: uid, accountEmail: email })
  return uid
}

// Vuelve a mandar el correo para elegir contraseña
export async function resendAccess(email) {
  if (isDemo) return
  await sendPasswordResetEmail(auth, email)
}

// Quita el acceso: borra la ficha de usuario y con ella el rol. La cuenta sigue existiendo
// en Firebase Authentication (desde el navegador no se puede borrar), pero ya no ve datos.
export async function revokeAccess(client, { keepClient = false } = {}) {
  if (!client.accountUid) return
  if (isDemo) await remove(COL.users, client.accountUid)
  else await deleteDoc(doc(firestore, COL.users, client.accountUid))
  if (!keepClient) await update(COL.clients, client.id, { accountUid: null, accountEmail: null })
}
