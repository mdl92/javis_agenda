import { useEffect, useRef, useState } from 'react'
import { HashRouter, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import AuthGate, { logout, useUser } from './auth/AuthGate'
import { MasterDataProvider, useMasterData } from './data/hooks'
import { isDemo, resetDemo } from './data/db'
import { todayISO } from './utils/dates'
import { IconDay, IconDumbbell, IconGroups, IconMore, IconUser, IconWeek, Logo } from './components/icons'
import WeekView from './pages/WeekView'
import DayView from './pages/DayView'
import GroupsPage from './pages/GroupsPage'
import GroupDetail from './pages/GroupDetail'
import ExercisesPage from './pages/ExercisesPage'
import ClientsPage from './pages/ClientsPage'
import ClientDetail from './pages/ClientDetail'

const NAV = [
  { to: '/semana', label: 'Semana', icon: IconWeek },
  { to: `/dia/${todayISO()}`, match: '/dia', label: 'Día', icon: IconDay },
  { to: '/grupos', label: 'Grupos', icon: IconGroups },
  { to: '/ejercicios', label: 'Ejercicios', icon: IconDumbbell },
  { to: '/clientes', label: 'Clientes', icon: IconUser },
]

function NavLinks({ className }) {
  const location = useLocation()
  return NAV.map(({ to, match, label, icon: Icon }) => (
    <NavLink
      key={label}
      to={to}
      className={({ isActive }) =>
        `${className} ${isActive || (match && location.pathname.startsWith(match)) ? 'active' : ''}`
      }
    >
      <Icon />
      <span>{label}</span>
    </NavLink>
  ))
}

// «Buenos días» de 6:00 a 13:59, «Buenas tardes» de 14:00 a 20:59 y «Buenas noches» el resto
function greetingFor(hour) {
  if (hour >= 6 && hour < 14) return 'Buenos días'
  if (hour >= 14 && hour < 21) return 'Buenas tardes'
  return 'Buenas noches'
}

// Saludo con el nombre de quien ha entrado; se actualiza solo al cambiar de franja
function Greeting() {
  const { name } = useUser()
  const [hour, setHour] = useState(() => new Date().getHours())
  useEffect(() => {
    const t = setInterval(() => setHour(new Date().getHours()), 60_000)
    return () => clearInterval(t)
  }, [])
  const text = greetingFor(hour)
  return <span className="greeting">{name ? `${text}, ${name}` : text}</span>
}

function AccountInfo() {
  const { name, setName } = useUser()
  const rename = async () => {
    const value = window.prompt('¿Cómo quieres que te salude la aplicación?', name)?.trim()
    if (!value || value === name) return
    try {
      await setName(value)
    } catch {
      alert('No se ha podido guardar el nombre. Revisa la conexión e inténtalo de nuevo.')
    }
  }
  return isDemo ? (
    <>
      <p>Estás en modo demo y los datos se guardan solo en este navegador. Conecta Firebase para guardarlos en la nube.</p>
      <button className="link-btn small" onClick={() => confirm('¿Restaurar los datos de ejemplo?') && resetDemo()}>
        Restaurar datos de ejemplo
      </button>
    </>
  ) : (
    <div className="account-actions">
      <button className="link-btn small" onClick={rename}>Cambiar tu nombre</button>
      <button className="link-btn small" onClick={logout}>Cerrar sesión</button>
    </div>
  )
}

function Layout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)
  const { error } = useMasterData()

  // El menú de los tres puntos se cierra al tocar fuera de él o al pulsar Escape
  useEffect(() => {
    if (!menuOpen) return
    const onPointer = (e) => {
      if (!menuRef.current?.contains(e.target)) setMenuOpen(false)
    }
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false)
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])

  return (
    <div className="app">
      {/* Escritorio: barra lateral */}
      <aside className="sidebar">
        <div className="brand"><Logo size={34} /> <Greeting /></div>
        <nav className="side-nav">
          <NavLinks className="nav-link" />
        </nav>
        <div className="sidebar-foot">
          <AccountInfo />
        </div>
      </aside>

      {/* Móvil: barra superior con la "ola" y menú de cuenta */}
      <header className="topbar">
        <div className="brand"><Logo size={32} /> <Greeting /></div>
        <div className="topbar-actions" ref={menuRef}>
          <button className="topbar-more" onClick={() => setMenuOpen((o) => !o)} aria-label="Más opciones" aria-expanded={menuOpen}>
            <IconMore />
          </button>
          {menuOpen && (
            <div className="topbar-menu" onClick={() => setMenuOpen(false)}>
              <AccountInfo />
            </div>
          )}
        </div>
      </header>

      <main className="main">
        {error && (
          <div className="note note-injury">
            No se han podido cargar los datos ({error.code || error.message}). Revisa las reglas de Firestore y la conexión a internet.
          </div>
        )}
        <Routes>
          <Route path="/" element={<Navigate to="/semana" replace />} />
          <Route path="/semana" element={<WeekView />} />
          <Route path="/dia" element={<DayView />} />
          <Route path="/dia/:date" element={<DayView />} />
          <Route path="/grupos" element={<GroupsPage />} />
          <Route path="/grupos/:id" element={<GroupDetail />} />
          <Route path="/ejercicios" element={<ExercisesPage />} />
          <Route path="/clientes" element={<ClientsPage />} />
          <Route path="/clientes/:id" element={<ClientDetail />} />
          <Route path="*" element={<Navigate to="/semana" replace />} />
        </Routes>
      </main>

      {/* Móvil: pestañas inferiores */}
      <nav className="tabbar" aria-label="Secciones">
        <NavLinks className="tab-link" />
      </nav>
    </div>
  )
}

export default function App() {
  return (
    <HashRouter>
      <AuthGate>
        <MasterDataProvider>
          <Layout />
        </MasterDataProvider>
      </AuthGate>
    </HashRouter>
  )
}
