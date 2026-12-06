import { useEffect, useState } from 'react'
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, sendPasswordResetEmail } from 'firebase/auth'
import { auth } from '../firebase'
import { isDemo } from '../data/db'
import { APP_NAME } from '../constants'
import { Logo } from '../components/icons'

// Con Firebase: pide login (email + contraseña) antes de mostrar la app.
// En modo demo: deja pasar directamente.
export default function AuthGate({ children }) {
  const [user, setUser] = useState(isDemo ? { demo: true } : undefined)

  useEffect(() => {
    if (isDemo) return
    return onAuthStateChanged(auth, (u) => setUser(u || null))
  }, [])

  if (user === undefined) return <div className="splash">Cargando la aplicación</div>
  if (!user) return <Login />
  return children
}

export function logout() {
  if (!isDemo) signOut(auth)
}

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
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
        <label className="field">
          <span className="field-label">Contraseña</span>
          <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        {error && <p className="small login-error">{error}</p>}
        <button className="btn btn-block" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
        <button type="button" className="link-btn small" onClick={reset}>He olvidado la contraseña</button>
      </form>
    </div>
  )
}
