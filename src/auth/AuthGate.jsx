import { createContext, useContext, useEffect, useState } from 'react'
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, sendPasswordResetEmail } from 'firebase/auth'
import { doc, onSnapshot, setDoc } from 'firebase/firestore'
import { auth, firestore } from '../firebase'
import { isDemo } from '../data/db'
import { APP_NAME } from '../constants'
import { IconEye, IconEyeOff, Logo } from '../components/icons'
import { Modal, Field } from '../components/ui'

// Usuario que ha entrado, disponible en toda la app con useUser()
const UserCtx = createContext({ name: '', setName: async () => {} })
export const useUser = () => useContext(UserCtx)

// Ficha de cada usuario en Firestore: users/{UID} con el campo «name».
// Se puede crear desde la app o a mano en la consola de Firebase.
const profileRef = (uid) => doc(firestore, 'users', uid)

// Con Firebase: pide login (email + contraseña) antes de mostrar la app.
// En modo demo: deja pasar directamente.
export default function AuthGate({ children }) {
  const [user, setUser] = useState(isDemo ? { demo: true } : undefined)
  const [profile, setProfile] = useState(undefined) // undefined = cargando
  const [askName, setAskName] = useState(true)

  useEffect(() => {
    if (isDemo) return
    return onAuthStateChanged(auth, (u) => {
      setUser(u || null)
      setProfile(undefined)
      setAskName(true)
    })
  }, [])

  // Lee la ficha del usuario y se actualiza si cambia (también si se edita en la consola)
  useEffect(() => {
    if (isDemo || !user?.uid) return
    return onSnapshot(
      profileRef(user.uid),
      (snap) => setProfile(snap.exists() ? snap.data() : null),
      () => setProfile(null),
    )
  }, [user?.uid])

  if (user === undefined) return <div className="splash">Cargando la aplicación</div>
  if (!user) return <Login />

  const name = isDemo ? '' : (profile?.name || '').trim()
  const setName = async (value) => {
    if (isDemo || !user.uid) return
    await setDoc(profileRef(user.uid), { name: value, email: user.email || '', updatedAt: Date.now() }, { merge: true })
  }

  return (
    <UserCtx.Provider value={{ name, setName }}>
      {children}
      {!isDemo && profile !== undefined && !name && askName && (
        <AskNameModal onSave={setName} onClose={() => setAskName(false)} />
      )}
    </UserCtx.Provider>
  )
}

// Se muestra al entrar si la cuenta todavía no tiene nombre
function AskNameModal({ onSave, onClose }) {
  const [value, setValue] = useState('')
  const [saving, setSaving] = useState(false)
  const save = async () => {
    if (!value.trim()) return
    setSaving(true)
    try {
      await onSave(value.trim())
      onClose()
    } catch {
      alert('No se ha podido guardar el nombre. Revisa la conexión e inténtalo de nuevo.')
      setSaving(false)
    }
  }
  return (
    <Modal
      title="¿Cómo quieres que te llamemos?"
      onClose={onClose}
      footer={
        <>
          <span className="spacer" />
          <button className="btn btn-secondary" onClick={onClose}>Ahora no</button>
          <button className="btn" onClick={save} disabled={saving || !value.trim()}>{saving ? 'Guardando…' : 'Guardar'}</button>
        </>
      }
    >
      <p className="muted small" style={{ marginTop: 0 }}>Es el nombre con el que te saludará la aplicación. Puedes cambiarlo cuando quieras desde el menú de tu cuenta.</p>
      <Field label="Tu nombre">
        <input autoFocus value={value} onChange={(e) => setValue(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && save()} />
      </Field>
    </Modal>
  )
}

export function logout() {
  if (!isDemo) signOut(auth)
}

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password)
    } catch {
      setError('Email o contraseña incorrectos.')
      setBusy(false)
    }
  }

  const reset = async () => {
    if (!email) return setError('Escribe tu email arriba y vuelve a pulsar el enlace.')
    await sendPasswordResetEmail(auth, email.trim()).catch(() => {})
    setError('Si el email existe, te hemos enviado un enlace para cambiar la contraseña.')
  }

  return (
    <div className="login-wrap">
      <form className="login" onSubmit={submit}>
        <div className="brand"><Logo size={60} /> <span>{APP_NAME}</span></div>
        <p className="login-sub">Entra para ver tu agenda de entrenamientos</p>
        <label className="field">
          <span className="field-label">Email</span>
          <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <div className="field">
          <label className="field-label" htmlFor="login-password">Contraseña</label>
          <div className="password-field">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Ocultar la contraseña' : 'Mostrar la contraseña'}
              aria-pressed={showPassword}
              title={showPassword ? 'Ocultar la contraseña' : 'Mostrar la contraseña'}
            >
              {showPassword ? <IconEyeOff size={20} /> : <IconEye size={20} />}
            </button>
          </div>
        </div>
        {error && <p className="small login-error">{error}</p>}
        <button className="btn btn-block" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
        <button type="button" className="link-btn small" onClick={reset}>He olvidado la contraseña</button>
      </form>
    </div>
  )
}
