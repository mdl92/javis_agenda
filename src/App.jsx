import { useEffect, useRef, useState } from 'react'
import { HashRouter, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import AuthGate, { logout } from './auth/AuthGate'
import { MasterDataProvider, useMasterData } from './data/hooks'
import { isDemo, resetDemo } from './data/db'
import { APP_NAME } from './constants'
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

function AccountInfo() {
  return isDemo ? (
    <>
      <p>Estás en modo demo y los datos se guardan solo en este navegador. Conecta Firebase para guardarlos en la nube.</p>
      <button className="link-btn small" onClick={() => confirm('¿Restaurar los datos de ejemplo?') && resetDemo()}>
        Restaurar datos de ejemplo
      </button>
    </>
  ) : (
    <button className="link-btn small" onClick={logout}>Cerrar sesión</button>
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
        <div className="brand"><Logo size={34} /> <span>{APP_NAME}</span></div>
        <nav className="side-nav">
          <NavLinks className="nav-link" />
        </nav>
        <div className="sidebar-foot">
          <AccountInfo />
        </div>
      </aside>

      {/* Móvil: barra superior con la "ola" y menú de cuenta */}
      <header className="topbar">
        <div className="brand"><Logo size={32} /> <span>{APP_NAME}</span></div>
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
