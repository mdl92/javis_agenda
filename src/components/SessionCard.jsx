import { Link } from 'react-router-dom'
import { Swatch, InjuryTag, Avatar } from './ui'
import { useMasterData, activeInjuries } from '../data/hooks'
import { weekdayLong, dayMonth } from '../utils/dates'

// Bloque de una sesión: grupo, personas con sus restricciones y plan de ejercicios.
export default function SessionCard({ session, onEdit, onRegister, showDate, showMembers = true }) {
  const { groupById, clientById, exerciseById } = useMasterData()
  const group = groupById[session.groupId]
  const members = (group?.memberIds || []).map((id) => clientById[id]).filter(Boolean)
  const plan = session.exercises || []
  // Solo se muestran las columnas que tienen algún dato
  const has = (k) => plan.some((r) => String(r[k] ?? '').trim())
  const cols = [
    ['sets', 'Series'],
    ['reps', 'Reps o tiempo'],
    ['load', 'Carga'],
    ['rest', 'Descanso'],
    ['notes', 'Notas'],
  ].filter(([k]) => has(k))

  return (
    <article className="session">
      <header className="session-head">
        <div>
          <div className="session-when">
            {showDate
              ? `${weekdayLong(session.date)} ${dayMonth(session.date)}, de ${session.start} a ${session.end}`
              : `De ${session.start} a ${session.end}`}
          </div>
          {showMembers ? (
            <>
              <h2>
                <Swatch color={group?.color} />
                {group ? <Link to={`/grupos/${group.id}`}>{group.name}</Link> : <span className="muted">Grupo borrado</span>}
              </h2>
              {session.focus && <div className="session-focus">{session.focus}</div>}
            </>
          ) : (
            // Dentro de la vista de grupo no hace falta repetir el nombre del grupo
            <h2>{session.focus || 'Sesión sin objetivo indicado'}</h2>
          )}
        </div>
        <div className="session-actions">
          {onRegister && <button className="btn btn-small" onClick={() => onRegister(session)}>Registrar asistencia</button>}
          {onEdit && <button className="btn btn-small btn-secondary" onClick={() => onEdit(session)}>Editar</button>}
        </div>
      </header>

      <div className={`session-body ${showMembers ? '' : 'no-people'}`}>
        {showMembers && (
          <section>
            <h3>Personas ({members.length})</h3>
            {!members.length && <p className="muted small">Este grupo todavía no tiene personas asignadas.</p>}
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
          </section>
        )}

        <section>
          <h3>Plan de la sesión</h3>
          {!plan.length && <p className="muted small">Todavía no hay ejercicios en esta sesión.</p>}
          {plan.length > 0 && (
            <div className="table-wrap">
              <table className="plan-table">
                <thead>
                  <tr>
                    <th>Ejercicio</th>
                    {cols.map(([k, label]) => (
                      <th key={k}>{label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {plan.map((r, i) => (
                    <tr key={i}>
                      <td>{exerciseById[r.exerciseId]?.name || 'Ejercicio borrado'}</td>
                      {cols.map(([k, label]) => (
                        <td key={k} data-label={label} className={k === 'notes' ? 'muted-cell' : ''}>{r[k]}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {session.notes && <p className="session-notes">{session.notes}</p>}
        </section>
      </div>
    </article>
  )
}
