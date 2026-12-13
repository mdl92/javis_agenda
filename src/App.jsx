import { useEffect, useRef, useState } from 'react'
import { HashRouter, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import AuthGate, { logout, useUser } from './auth/AuthGate'
import { MasterDataProvider, useMasterData } from './data/hooks'
import { isDemo, resetDemo } from './data/db'
import { todayISO } from './utils/dates'
import { IconDay, IconDumbbell, IconGroups, IconMore, IconThumb, IconUser, IconWeek, Logo } from './components/icons'
import WeekView from './pages/WeekView'
import DayView from './pages/DayView'
import GroupsPage from './pages/GroupsPage'
import GroupDetail from './pages/GroupDetail'
import ExercisesPage from './pages/ExercisesPage'
import ClientsPage from './pages/ClientsPage'
import ClientDetail from './pages/ClientDetail'
import CoachToday from './pages/CoachToday'
import PlayerHome from './pages/PlayerHome'

// Secciones del menú y qué tipos de cuenta las ven
const NAV = [
  { to: '/semana', label: 'Semana', icon: IconWeek, roles: ['preparador'] },
  { to: `/dia/${todayISO()}`, match: '/dia', label: 'Día', icon: IconDay, roles: ['preparador'] },
  { to: '/grupos', label: 'Grupos', icon: IconGroups, roles: ['preparador'] },
  { to: '/ejercicios', label: 'Ejercicios', icon: IconDumbbell, roles: ['preparador'] },
  { to: '/clientes', label: 'Clientes', icon: IconUser, roles: ['preparador'] },
  { to: '/seguimiento', label: 'Seguimiento', icon: IconThumb, roles: ['preparador'] },
  { to: '/hoy', label: 'Hoy', icon: IconDay, roles: ['entrenador'] },
  { to: '/jugadores', label: 'Jugadores', icon: IconUser, roles: ['entrenador'] },
]

// Página de inicio de cada tipo de cuenta
const HOME = { preparador: '/semana', entrenador: '/hoy', jugador: '/inicio' }

function useNav() {
  const { role } = useUser()
  return NAV.filter((n) => n.roles.includes(role))
}

function NavLinks({ items, className }) {
  const location = useLocation()
  return items.map(({ to, match, label, icon: Icon }) => (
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
  const error = useMasterData()?.error
  const { role } = useUser()
  const nav = useNav()
  const home = HOME[role]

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
        {nav.length > 1 && (
          <nav className="side-nav">
            <NavLinks items={nav} className="nav-link" />
          </nav>
        )}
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
          {role === 'preparador' && (
            <>
              <Route path="/semana" element={<WeekView />} />
              <Route path="/dia" element={<DayView />} />
              <Route path="/dia/:date" element={<DayView />} />
              <Route path="/grupos" element={<GroupsPage />} />
              <Route path="/grupos/:id" element={<GroupDetail />} />
              <Route path="/ejercicios" element={<ExercisesPage />} />
              <Route path="/clientes" element={<ClientsPage />} />
              <Route path="/clientes/:id" element={<ClientDetail />} />
              <Route path="/seguimiento" element={<CoachToday />} />
            </>
          )}
          {role === 'entrenador' && (
            <>
              <Route path="/hoy" element={<CoachToday />} />
              <Route path="/jugadores" element={<ClientsPage />} />
            </>
          )}
          {role === 'jugador' && <Route path="/inicio" element={<PlayerHome />} />}
          <Route path="*" element={<Navigate to={home} replace />} />
        </Routes>
      </main>

      {/* Móvil: pestañas inferiores */}
      {nav.length > 1 && (
        <nav className="tabbar" aria-label="Secciones">
          <NavLinks items={nav} className="tab-link" />
        </nav>
      )}
    </div>
  )
}

// Ejercicios, jugadores y grupos solo se cargan para quien puede leerlos todos.
// Los jugadores leen únicamente sus propios datos.
function RoleData({ children }) {
  const { role } = useUser()
  return role === 'jugador' ? children : <MasterDataProvider role={role}>{children}</MasterDataProvider>
}

export default function App() {
  return (
    <HashRouter>
      <AuthGate>
        <RoleData>
          <Layout />
        </RoleData>
      </AuthGate>
    </HashRouter>
  )
}
