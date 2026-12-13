import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PageHeader, Empty, Swatch, plural, RowActions, SearchInput, FilterChip, Avatar } from '../components/ui'
import { IconUser } from '../components/icons'
import { deleteClient } from '../data/actions'
import ClientForm from '../components/ClientForm'
import { useMasterData, activeInjuries } from '../data/hooks'
import { useUser } from '../auth/AuthGate'
import { CLIENT_KINDS, kindOf } from '../constants'

export default function ClientsPage() {
  const { clients, groups, loading } = useMasterData()
  const navigate = useNavigate()
  const { role } = useUser()
  // El entrenador de tenis ve solo jugadores, puede crearlos y editarlos pero no borrarlos
  const isCoach = role === 'entrenador'
  const [kind, setKind] = useState('')
  const [q, setQ] = useState('')
  const [onlyInjured, setOnlyInjured] = useState(false)
  const [showInactive, setShowInactive] = useState(false)
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState(null)

  const groupsOf = (id) => groups.filter((g) => (g.memberIds || []).includes(id))

  const list = useMemo(
    () =>
      clients.filter(
        (c) =>
          (showInactive || c.active !== false) &&
          (!kind || kindOf(c) === kind) &&
          (!onlyInjured || activeInjuries(c).length) &&
          c.name.toLowerCase().includes(q.toLowerCase()),
      ),
    [clients, q, onlyInjured, showInactive, kind],
  )

  const injuredTotal = clients.filter((c) => c.active !== false && activeInjuries(c).length).length

  return (
    <div>
      <PageHeader
        title={isCoach ? 'Jugadores' : 'Clientes'}
        subtitle={`${isCoach ? plural(clients.filter((c) => c.active !== false).length, 'jugador activo', 'jugadores activos') : plural(clients.filter((c) => c.active !== false).length, 'ficha activa', 'fichas activas')}, ${injuredTotal ? `${injuredTotal} con alguna lesión activa` : 'ninguno con lesión activa'}`}
        action={{ label: isCoach ? 'Nuevo jugador' : 'Nueva ficha', onClick: () => setCreating(true) }}
      />

      <div className="toolbar">
        <SearchInput placeholder="Buscar por nombre" value={q} onChange={setQ} />
        <div className="chips">
          {!isCoach &&
            Object.entries(CLIENT_KINDS).map(([value, label]) => (
              <FilterChip key={value} active={kind === value} onChange={(on) => setKind(on ? value : '')}>{label}</FilterChip>
            ))}
          <FilterChip active={onlyInjured} onChange={setOnlyInjured}>Solo lesionados</FilterChip>
          <FilterChip active={showInactive} onChange={setShowInactive}>Mostrar inactivos</FilterChip>
        </div>
      </div>

      {!loading && !list.length && (q || onlyInjured ? (
        <Empty>Nadie coincide con la búsqueda.</Empty>
      ) : (
        <Empty icon={IconUser} action={{ label: isCoach ? 'Añadir el primer jugador' : 'Añadir la primera ficha', onClick: () => setCreating(true) }}>
          {isCoach ? 'Todavía no hay ningún jugador.' : 'Todavía no has añadido ninguna ficha.'}
        </Empty>
      ))}

      {list.length > 0 && (
        <div className="table-wrap panel">
          <table className={`table-cards ${isCoach ? '' : 'clickable'}`}>
            <thead>
              <tr>
                <th>Nombre</th>
                {!isCoach && <th>Tipo</th>}
                <th>Nivel</th>
                <th>Grupos</th>
                <th>Lesiones activas</th>
                <th>Teléfono</th>
                <th>App</th>
                <th><span className="sr-only">Acciones</span></th>
              </tr>
            </thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.id} className={c.active === false ? 'row-off' : ''} onClick={isCoach ? undefined : () => navigate(`/clientes/${c.id}`)}>
                  <td className="card-title">
                    <span className="name-with-avatar">
                      <Avatar name={c.name} size={34} />
                      {isCoach ? <span className="cell-name">{c.name}</span> : <Link to={`/clientes/${c.id}`} className="cell-name">{c.name}</Link>}
                    </span>
                  </td>
                  {!isCoach && <td data-label="Tipo" className="muted">{CLIENT_KINDS[kindOf(c)]}</td>}
                  <td data-label="Nivel" className="muted">{c.level}</td>
                  <td data-label="Grupos">
                    {groupsOf(c.id).map((g) => (
                      <div key={g.id} className="small"><Swatch color={g.color} /> {g.name}</div>
                    ))}
                  </td>
                  <td data-label="Lesiones">
                    {activeInjuries(c).length ? (
                      <span style={{ color: 'var(--error-ink)' }}>{activeInjuries(c).map((i) => i.zone).join(', ')}</span>
                    ) : (
                      <span className="muted">Ninguna</span>
                    )}
                  </td>
                  <td data-label="Teléfono" className="muted">{c.phone}</td>
                  <td data-label="App" className="muted">{c.accountUid ? 'Con acceso' : 'Sin acceso'}</td>
                  <td className="cell-actions">
                    <RowActions name={c.name} onEdit={() => setEditing(c)} onDelete={isCoach ? undefined : () => deleteClient(c, groups)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && <ClientForm client={editing} onClose={() => setEditing(null)} />}
      {creating && <ClientForm onClose={() => setCreating(false)} onSaved={isCoach ? undefined : (id) => navigate(`/clientes/${id}`)} />}
    </div>
  )
}
