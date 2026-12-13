import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PageHeader, Empty, plural, RowActions, Avatar } from '../components/ui'
import { IconGroups } from '../components/icons'
import { deleteGroup } from '../data/actions'
import GroupForm from '../components/GroupForm'
import { useCollection, useMasterData, activeInjuries } from '../data/hooks'
import { COL } from '../data/db'
import { todayISO, byTime, weekdayLong, dayMonth } from '../utils/dates'

export default function GroupsPage() {
  const { groups, clientById, loading } = useMasterData()
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState(null)
  const navigate = useNavigate()

  // Próxima sesión de cada grupo
  const { data: upcoming } = useCollection(COL.sessions, [['date', '>=', todayISO()]])
  const nextByGroup = {}
  ;[...upcoming].sort(byTime).forEach((s) => {
    if (!nextByGroup[s.groupId]) nextByGroup[s.groupId] = s
  })

  return (
    <div>
      <PageHeader
        title="Grupos"
        subtitle="Para entrenamientos individuales, crea un grupo con una sola persona."
        action={{ label: 'Nuevo grupo', onClick: () => setCreating(true) }}
      />

      {!loading && !groups.length && (
        <Empty icon={IconGroups} action={{ label: 'Crear el primer grupo', onClick: () => setCreating(true) }}>
          Todavía no has creado ningún grupo.
        </Empty>
      )}

      {groups.length > 0 && (
        <div className="table-wrap panel">
          <table className="clickable table-cards">
            <thead>
              <tr>
                <th>Grupo</th>
                <th>Personas</th>
                <th>Lesiones activas</th>
                <th>Próxima sesión</th>
                <th><span className="sr-only">Acciones</span></th>
              </tr>
            </thead>
            <tbody>
              {groups.map((g) => {
                const members = (g.memberIds || []).map((id) => clientById[id]).filter(Boolean)
                const injured = members.filter((m) => activeInjuries(m).length)
                const next = nextByGroup[g.id]
                return (
                  <tr key={g.id} onClick={() => navigate(`/grupos/${g.id}`)}>
                    <td className="card-title">
                      <span className="name-with-avatar">
                        <Avatar name={g.name} color={g.color} size={34} />
                        <span>
                          <Link to={`/grupos/${g.id}`} className="cell-name">{g.name}</Link>
                          {g.description && <span className="muted small block">{g.description}</span>}
                        </span>
                      </span>
                    </td>
                    <td data-label="Personas">
                      <div>
                        {members.length === 1 ? 'Individual' : plural(members.length, 'persona', 'personas')}
                        <div className="muted small">{members.map((m) => m.name.split(' ')[0]).join(', ')}</div>
                      </div>
                    </td>
                    <td data-label="Lesiones">
                      {injured.length ? (
                        <span style={{ color: 'var(--error-ink)' }}>{injured.map((m) => m.name.split(' ')[0]).join(', ')}</span>
                      ) : (
                        <span className="muted">Ninguna</span>
                      )}
                    </td>
                    <td data-label="Próxima">
                      {next ? (
                        <div>
                          {weekdayLong(next.date)} {dayMonth(next.date)}, {next.start}
                          {next.focus && <div className="muted small">{next.focus}</div>}
                        </div>
                      ) : (
                        <span className="muted">Sin programar</span>
                      )}
                    </td>
                    <td className="cell-actions">
                      <RowActions name={g.name} onEdit={() => setEditing(g)} onDelete={() => deleteGroup(g)} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {editing && <GroupForm group={editing} onClose={() => setEditing(null)} />}
      {creating && <GroupForm onClose={() => setCreating(false)} onSaved={(id) => navigate(`/grupos/${id}`)} />}
    </div>
  )
}
