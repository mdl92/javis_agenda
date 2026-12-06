import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { PageHeader, InjuryTag, Empty, plural, Avatar } from '../components/ui'
import SessionCard from '../components/SessionCard'
import SessionEditor from '../components/SessionEditor'
import AttendanceModal from '../components/AttendanceModal'
import GroupForm from '../components/GroupForm'
import { useCollection, useMasterData, activeInjuries } from '../data/hooks'
import { COL } from '../data/db'
import { deleteGroup } from '../data/actions'
import { todayISO, byTime, shortDate, startOfWeek } from '../utils/dates'

export default function GroupDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { groupById, clientById, loading } = useMasterData()
  const group = groupById[id]
  const { data } = useCollection(COL.sessions, [['groupId', '==', id]])
  const [editing, setEditing] = useState(null)
  const [registering, setRegistering] = useState(null)
  const [editGroup, setEditGroup] = useState(false)
  const [showPast, setShowPast] = useState(false)

  if (loading) return null
  if (!group) return <Empty>No se encuentra este grupo. <Link to="/grupos">Volver a la lista de grupos</Link></Empty>

  const today = todayISO()
  const sessions = [...data].sort(byTime)
  // Se muestra la semana actual completa (también los días ya pasados) y lo que venga después
  const weekStart = startOfWeek(today)
  const upcoming = sessions.filter((s) => s.date >= weekStart)
  const past = sessions.filter((s) => s.date < weekStart).reverse()
  const members = (group.memberIds || []).map((m) => clientById[m]).filter(Boolean)

  const del = async () => {
    if (await deleteGroup(group)) navigate('/grupos')
  }

  return (
    <div>
      <PageHeader
        lead={<Avatar name={group.name} color={group.color} size={52} />}
        title={group.name}
        subtitle={group.description || (members.length === 1 ? 'Entrenamiento individual' : plural(members.length, 'persona', 'personas'))}
        action={{ label: 'Nueva sesión', onClick: () => setEditing({ date: today, groupId: id }) }}
      >
        <button className="btn btn-danger" onClick={del}>Borrar grupo</button>
        <button className="btn btn-secondary" onClick={() => setEditGroup(true)}>Editar grupo</button>
      </PageHeader>

      <div className="two-col">
        <aside>
          <h2 className="section-title">Personas del grupo</h2>
          {!members.length && <p className="muted small">Todavía no hay nadie en este grupo. Puedes añadir personas desde «Editar grupo».</p>}
          <ul className="people">
            {members.map((m) => (
              <li key={m.id} className="person">
                <Avatar name={m.name} size={30} />
                <div>
                  <Link to={`/clientes/${m.id}`}>{m.name}</Link>
                  <InjuryTag client={m} />
                  {activeInjuries(m)
                    .filter((i) => i.restrictions)
                    .map((i) => (
                      <div key={i.id} className="restriction">{i.restrictions}</div>
                    ))}
                </div>
              </li>
            ))}
          </ul>
        </aside>

        <div>
          <h2 className="section-title">Sesiones de esta semana y siguientes</h2>
          {!upcoming.length && <Empty>Este grupo no tiene sesiones programadas a partir de esta semana.</Empty>}
          <div>
            {upcoming.map((s) => (
              <SessionCard key={s.id} session={s} showDate showMembers={false} onEdit={setEditing} onRegister={setRegistering} />
            ))}
          </div>

          {past.length > 0 && (
            <div style={{ marginTop: 28 }}>
              <div className="section-head">
                <h2 className="section-title">Sesiones anteriores ({past.length})</h2>
                <button className="text-btn" onClick={() => setShowPast((v) => !v)}>{showPast ? 'Ocultar' : 'Mostrar'}</button>
              </div>
              {showPast && (
                <ul className="past-list">
                  {past.map((s) => (
                    <li key={s.id}>
                      <button className="link-btn" onClick={() => setEditing(s)}>
                        {shortDate(s.date)}, {s.start}. {s.focus || 'Sesión sin objetivo'}, {plural(s.exercises?.length || 0, 'ejercicio', 'ejercicios')}
                      </button>
                      <button className="btn btn-small btn-secondary" onClick={() => setRegistering(s)}>Asistencia</button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>

      {editing && <SessionEditor session={editing} onClose={() => setEditing(null)} />}
      {registering && <AttendanceModal session={registering} onClose={() => setRegistering(null)} />}
      {editGroup && <GroupForm group={group} onClose={() => setEditGroup(false)} onDeleted={() => navigate('/grupos')} />}
    </div>
  )
}
