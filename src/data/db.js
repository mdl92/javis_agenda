// Capa de datos única para toda la app.
// - Con Firebase configurado, usa Firestore.
// - Sin configurar, usa el modo demo en localStorage (con la misma API).
//
// Los filtros se pasan como [[campo, operador, valor], ...]
// Operadores soportados: '==', '>=', '<=', 'array-contains'

import {
  collection,
  query,
  where,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDocs,
  writeBatch,
  setDoc,
} from 'firebase/firestore'
import { firestore, isFirebaseConfigured } from '../firebase'
import { buildSeed } from './seed'

export const COL = {
  exercises: 'exercises',
  clients: 'clients',
  groups: 'groups',
  sessions: 'sessions',
  logs: 'trainingLogs',
  users: 'users',
  wellness: 'wellness', // cuestionario de descanso de cada mañana
  afterTraining: 'afterTraining', // cuestionario después de entrenar (tenis o físico)
  plans: 'dayPlans', // plan del día que envía el entrenador o el preparador
}

export const isDemo = !isFirebaseConfigured

/* ------------------------------------------------------------------ */
/* Firestore                                                           */
/* ------------------------------------------------------------------ */

const fs = {
  subscribe(name, constraints, cb, onError) {
    const q = query(collection(firestore, name), ...constraints.map(([f, op, v]) => where(f, op, v)))
    return onSnapshot(
      q,
      (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (err) => {
        console.error(err)
        onError?.(err)
      },
    )
  },
  subscribeDoc(name, id, cb, onError) {
    return onSnapshot(
      doc(firestore, name, id),
      (snap) => cb(snap.exists() ? { id: snap.id, ...snap.data() } : null),
      (err) => {
        console.error(err)
        onError?.(err)
      },
    )
  },
  async create(name, data) {
    const ref = await addDoc(collection(firestore, name), { ...data, createdAt: Date.now() })
    return ref.id
  },
  async createMany(name, items) {
    const batch = writeBatch(firestore)
    items.forEach((item) => batch.set(doc(collection(firestore, name)), { ...item, createdAt: Date.now() }))
    await batch.commit()
  },
  async update(name, id, data) {
    await updateDoc(doc(firestore, name, id), { ...data, updatedAt: Date.now() })
  },
  // Crea o completa un documento con un id elegido
  async set(name, id, data) {
    await setDoc(doc(firestore, name, id), { ...data, updatedAt: Date.now() }, { merge: true })
  },
  async remove(name, id) {
    await deleteDoc(doc(firestore, name, id))
  },
  async find(name, constraints) {
    const q = query(collection(firestore, name), ...constraints.map(([f, op, v]) => where(f, op, v)))
    const snap = await getDocs(q)
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
  },
  async removeWhere(name, constraints) {
    const q = query(collection(firestore, name), ...constraints.map(([f, op, v]) => where(f, op, v)))
    const snap = await getDocs(q)
    const batch = writeBatch(firestore)
    snap.docs.forEach((d) => batch.delete(d.ref))
    await batch.commit()
  },
}

/* ------------------------------------------------------------------ */
/* Modo demo (localStorage)                                            */
/* ------------------------------------------------------------------ */

const STORAGE_KEY = 'planner-entrenos-demo-v1'
const listeners = new Set()
let store = null

function load() {
  if (store) return store
  try {
    store = JSON.parse(localStorage.getItem(STORAGE_KEY))
  } catch {
    store = null
  }
  if (!store) {
    store = buildSeed()
    save()
  }
  return store
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
  } catch {
    /* sin almacenamiento: seguimos en memoria */
  }
  listeners.forEach((l) => l())
}

function matches(item, constraints) {
  return constraints.every(([f, op, v]) => {
    const x = item[f]
    if (op === '==') return x === v
    if (op === '>=') return x >= v
    if (op === '<=') return x <= v
    if (op === 'array-contains') return Array.isArray(x) && x.includes(v)
    return true
  })
}

function list(name, constraints) {
  const col = load()[name] || {}
  return Object.entries(col)
    .map(([id, d]) => ({ id, ...d }))
    .filter((d) => matches(d, constraints))
}

const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)

const local = {
  subscribe(name, constraints, cb) {
    const run = () => cb(list(name, constraints))
    listeners.add(run)
    queueMicrotask(run)
    return () => listeners.delete(run)
  },
  subscribeDoc(name, id, cb) {
    const run = () => {
      const d = load()[name]?.[id]
      cb(d ? { id, ...d } : null)
    }
    listeners.add(run)
    queueMicrotask(run)
    return () => listeners.delete(run)
  },
  async create(name, data) {
    const s = load()
    const id = newId()
    s[name] = { ...(s[name] || {}), [id]: { ...data, createdAt: Date.now() } }
    save()
    return id
  },
  async createMany(name, items) {
    const s = load()
    s[name] = { ...(s[name] || {}) }
    items.forEach((item) => (s[name][newId()] = { ...item, createdAt: Date.now() }))
    save()
  },
  async update(name, id, data) {
    const s = load()
    s[name] = { ...s[name], [id]: { ...s[name][id], ...data, updatedAt: Date.now() } }
    save()
  },
  async set(name, id, data) {
    const s = load()
    const prev = s[name]?.[id]
    s[name] = { ...s[name], [id]: { createdAt: Date.now(), ...prev, ...data, updatedAt: Date.now() } }
    save()
  },
  async remove(name, id) {
    const s = load()
    const copy = { ...s[name] }
    delete copy[id]
    s[name] = copy
    save()
  },
  async find(name, constraints) {
    return list(name, constraints)
  },
  async removeWhere(name, constraints) {
    const s = load()
    const ids = list(name, constraints).map((d) => d.id)
    const copy = { ...s[name] }
    ids.forEach((id) => delete copy[id])
    s[name] = copy
    save()
  },
}

export function resetDemo() {
  store = buildSeed()
  save()
}

/* ------------------------------------------------------------------ */

const impl = isDemo ? local : fs

export const subscribe = (...a) => impl.subscribe(...a)
export const subscribeDoc = (...a) => impl.subscribeDoc(...a)
export const create = (...a) => impl.create(...a)
export const createMany = (...a) => impl.createMany(...a)
export const update = (...a) => impl.update(...a)
export const set = (...a) => impl.set(...a)
export const remove = (...a) => impl.remove(...a)
export const find = (...a) => impl.find(...a)
export const removeWhere = (...a) => impl.removeWhere(...a)
