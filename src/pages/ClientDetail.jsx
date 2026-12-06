import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { PageHeader, Modal, Field, Empty, Swatch, confirmDelete, plural, Avatar } from '../components/ui'
import ClientForm from '../components/ClientForm'
import { useCollection, useMasterData } from '../data/hooks'
import { COL, update, remove, create } from '../data/db'
import { deleteClient } from '../data/actions'
import { INJURY_STATUS } from '../constants'
import { shortDate, todayISO, addDays, fromISO } from '../utils/dates'

const newId = () => Math.random().toString(36).slice(2, 10)

function age(birthDate) {
  if (!birthDate) return null
  const b = fromISO(birthDate)
  const n = new Date()
  let a = n.getFullYear() - b.getFullYear()
  if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--
  return a
}

export default function ClientDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { clientById, groups, loading } = useMasterData()
  const client = clientById[id]
  const { data: logsRaw } = useCollection(COL.logs, [['clientId', '==', id]])
  const [editData, setEditData] = useState(false)
  const [injury, setInjury] = useState(null)
  const [log, setLog] = useState(null)

  if (loading) return null
  if (!client) return <Empty>No se encuentra este cliente. <Link to="/clientes">Volver a la lista de clientes</Link></Empty>

  const myGroups = groups.filter((g) => (g.memberIds || []).includes(id))
  const injuries = [...(client.injuries || [])].sort(
    (a, b) => (a.status === 'recuperada') - (b.status === 'recuperada') || (b.startDate || '').localeCompare(a.startDate || ''),
  )
  const logs = [...logsRaw].sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0))

  const since = addDays(todayISO(), -30)
  const last30 = logs.filter((l) => l.date >= since)
  const attended30 = last30.filter((l) => l.attended).length
  const rpes = last30.filter((l) => l.attended && l.rpe !== '' && l.rpe != null).map((l) => Number(l.rpe))
  const avgRpe = rpes.length ? (rpes.reduce((a, b) => a + b, 0) / rpes.length).toFixed(1) : '–'

  const saveInjuries = (list) => update(COL.clients, id, { injuries: list })

  const markRecovered = (inj) =>
    saveInjuries(client.injuries.map((i) => (i.id === inj.id ? { ...i, status: 'recuperada', endDate: i.endDate || todayISO() } : i)))

  const delClient = async () => {
    if (await deleteClient(client, groups)) navigate('/clientes')
  }

  const a = age(client.birthDate)

  return (
    <div>
      <PageHeader
        lead={<Avatar name={client.name} size={52} />}
        title={client.name}
        subtitle={[client.level, a != null && `${a} años`, client.active === false && 'actualmente inactivo'].filter(Boolean).join(', ')}
      >
        <button className="btn btn-danger" onClick={delClient}>Borrar cliente</button>
        <button className="btn btn-secondary" onClick={() => setEditData(true)}>Editar datos</button>
      </PageHeader>

      <div className="two-col">
        <aside>
          <section className="side-section">
            <div className="section-head">
              <h2 className="section-title">Lesiones</h2>
              <button className="text-btn" onClick={() => setInjury({ status: 'activa', startDate: todayISO() })}>Añadir lesión</button>
            </div>
            {!injuries.length && <p className="muted small">No tiene ninguna lesión registrada.</p>}
            <ul className="injuries">
              {injuries.map((i) => {
                const st = INJURY_STATUS.find((x) => x.value === i.status)
                return (
                  <li key={i.id} className={i.status === 'recuperada' ? 'injury-past' : ''}>
                    <div className="injury-top">
                      <span className="injury-zone">{i.zone}</span>
                      <span className={`status ${st?.className || ''}`}>{st?.label}</span>
                    </div>
                    {i.description && <div>{i.description}</div>}
                    {i.restrictions && <div className="small">Restricciones: {i.restrictions}</div>}
                    <div className="muted small">
                      Desde el {shortDate(i.startDate)}{i.endDate ? ` hasta el ${shortDate(i.endDate)}` : ''}
                    </div>
                    <div className="injury-actions">
                      {i.status !== 'recuperada' && (
                        <button className="text-btn" onClick={() => markRecovered(i)}>Marcar como recuperada</button>
                      )}
                      <button className="text-btn" onClick={() => setInjury(i)}>Editar</button>
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>

          <section className="side-section">
            <h2 className="section-title">Datos de contacto</h2>
            <dl className="info">
              <dt>Teléfono</dt>
              <dd>{client.phone ? <a href={`tel:${client.phone}`}>{client.phone}</a> : <span className="muted">Sin indicar</span>}</dd>
              <dt>Email</dt>
              <dd>{client.email ? <a href={`mailto:${client.email}`}>{client.email}</a> : <span className="muted">Sin indicar</span>}</dd>
              {client.birthDate && (<><dt>Nacimiento</dt><dd>{shortDate(client.birthDate)}</dd></>)}
              <dt>Grupos</dt>
              <dd>
                {!myGroups.length && <span className="muted">No está en ningún grupo</span>}
                {myGroups.map((g) => (
                  <div key={g.id}><Swatch color={g.color} /> <Link to={`/grupos/${g.id}`}>{g.name}</Link></div>
                ))}
              </dd>
            </dl>
            {client.notes && <p className="client-notes">{client.notes}</p>}
          </section>
        </aside>

        <section>
          <div className="section-head">
            <h2 className="section-title">Registro de entrenamientos</h2>
            <button className="btn btn-small btn-secondary" onClick={() => setLog({ date: todayISO(), attended: true, rpe: '', notes: '', focus: '' })}>
              Añadir entrada
            </button>
          </div>
          <p className="summary-line">
            {last30.length ? (
              <>
                En los últimos 30 días ha venido a <strong>{plural(attended30, 'sesión', 'sesiones')}</strong>
                {last30.length - attended30 > 0 && <> y ha faltado a <strong>{last30.length - attended30}</strong></>}
                {avgRpe !== '–' && <>, con un esfuerzo medio (RPE) de <strong>{avgRpe}</strong></>}.
              </>
            ) : (
              'No hay entrenamientos registrados en los últimos 30 días. Las sesiones de grupo se registran desde la vista del día con el botón «Registrar asistencia».'
            )}
          </p>

          {logs.length > 0 && (
            <div className="table-wrap panel">
              <table className="clickable table-cards">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Entrenamiento</th>
                    <th>Asistencia</th>
                    <th>RPE</th>
                    <th>Notas</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((l) => (
                    <tr key={l.id} onClick={() => setLog(l)}>
                      <td data-label="Fecha" style={{ whiteSpace: 'nowrap' }}>{shortDate(l.date)}</td>
                      <td className="cell-name card-title">{l.focus || 'Entrenamiento'}</td>
                      <td data-label="Asistencia">{l.attended ? 'Asistió' : <span style={{ color: 'var(--error-ink)' }}>No asistió</span>}</td>
                      <td data-label="RPE">{l.attended && l.rpe !== '' && l.rpe != null ? l.rpe : ''}</td>
                      <td data-label="Notas" className="muted small">{l.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {editData && <ClientForm client={client} onClose={() => setEditData(false)} onDeleted={() => navigate('/clientes')} />}
      {injury && (
        <InjuryForm
          injury={injury}
          onClose={() => setInjury(null)}
          onSave={(inj) => {
            const list = client.injuries || []
            const exists = list.some((i) => i.id === inj.id)
            saveInjuries(exists ? list.map((i) => (i.id === inj.id ? inj : i)) : [...list, inj])
            setInjury(null)
          }}
          onDelete={(inj) => {
            saveInjuries((client.injuries || []).filter((i) => i.id !== inj.id))
            setInjury(null)
          }}
        />
      )}
      {log && <LogForm log={log} clientId={id} onClose={() => setLog(null)} />}
    </div>
  )
}

function InjuryForm({ injury, onClose, onSave, onDelete }) {
  const isNew = !injury.id
  const [form, setForm] = useState({
    id: injury.id || newId(),
    zone: injury.zone || '',
    description: injury.description || '',
    restrictions: injury.restrictions || '',
    startDate: injury.startDate || todayISO(),
    endDate: injury.endDate || '',
    status: injury.status || 'activa',
  })
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))

  return (
    <Modal
      title={isNew ? 'Nueva lesión' : 'Editar lesión'}
      onClose={onClose}
      footer={
        <>
          {!isNew && (
            <button className="btn btn-danger" onClick={() => confirmDelete('esta lesión') && onDelete(form)}>Borrar</button>
          )}
          <span className="spacer" />
          <button className="btn btn-secondary" onClick={onClose}>Cancelar</button>
          <button className="btn" onClick={() => (form.zone.trim() ? onSave(form) : alert('Indica la zona'))}>Guardar</button>
        </>
      }
    >
      <div className="grid-2">
        <Field label="Zona">
          <input autoFocus value={form.zone} placeholder="Rodilla derecha, zona lumbar" onChange={(e) => set({ zone: e.target.value })} />
        </Field>
        <Field label="Estado">
          <select value={form.status} onChange={(e) => set({ status: e.target.value })}>
            {INJURY_STATUS.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Descripción / diagnóstico">
        <input value={form.description} onChange={(e) => set({ description: e.target.value })} />
      </Field>
      <Field label="Restricciones para los entrenamientos" hint="Se mostrará como aviso al planificar sesiones y en la vista del día">
        <textarea rows={2} value={form.restrictions} placeholder="Por ejemplo, sin saltos y sin press por encima de la cabeza" onChange={(e) => set({ restrictions: e.target.value })} />
      </Field>
      <div className="grid-2">
        <Field label="Fecha de inicio">
          <input type="date" value={form.startDate} onChange={(e) => set({ startDate: e.target.value })} />
        </Field>
        <Field label="Fecha de alta">
          <input type="date" value={form.endDate} onChange={(e) => set({ endDate: e.target.value })} />
        </Field>
      </div>
    </Modal>
  )
}

function LogForm({ log, clientId, onClose }) {
  const isNew = !log.id
  const [form, setForm] = useState({
    date: log.date,
    attended: log.attended !== false,
    rpe: log.rpe ?? '',
    focus: log.focus || '',
    notes: log.notes || '',
  })
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))

  const save = async () => {
    const data = { ...form, rpe: form.rpe === '' ? '' : Number(form.rpe), clientId }
    if (isNew) await create(COL.logs, { ...data, sessionId: null, groupId: null })
    else await update(COL.logs, log.id, data)
    onClose()
  }
  const del = async () => {
    if (!confirmDelete('esta entrada')) return
    await remove(COL.logs, log.id)
    onClose()
  }

  return (
    <Modal
      title={isNew ? 'Nueva entrada' : 'Editar entrada'}
      onClose={onClose}
      footer={
        <>
          {!isNew && <button className="btn btn-danger" onClick={del}>Borrar</button>}
          <span className="spacer" />
          <button className="btn btn-secondary" onClick={onClose}>Cancelar</button>
          <button className="btn" onClick={save}>Guardar</button>
        </>
      }
    >
      <div className="grid-2">
        <Field label="Fecha">
          <input type="date" value={form.date} onChange={(e) => set({ date: e.target.value })} />
        </Field>
        <Field label="RPE (1–10)">
          <select value={form.rpe} onChange={(e) => set({ rpe: e.target.value })}>
            <option value="">–</option>
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Entrenamiento">
        <input value={form.focus} placeholder="Por ejemplo, sesión individual de fuerza" onChange={(e) => set({ focus: e.target.value })} />
      </Field>
      <Field label="Notas">
        <textarea rows={3} value={form.notes} onChange={(e) => set({ notes: e.target.value })} />
      </Field>
      <label className="check-item">
        <input type="checkbox" checked={form.attended} onChange={(e) => set({ attended: e.target.checked })} />
        <span>Asistió</span>
      </label>
    </Modal>
  )
}
