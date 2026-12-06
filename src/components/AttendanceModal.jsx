import { useEffect, useState } from 'react'
import { Modal, InjuryTag } from './ui'
import { useMasterData } from '../data/hooks'
import { COL, find, create, update } from '../data/db'
import { longDate } from '../utils/dates'

// Registrar de una vez la asistencia, el esfuerzo (RPE) y notas de cada
// persona del grupo en una sesión. Queda guardado en la ficha de cada cliente.
export default function AttendanceModal({ session, onClose }) {
  const { groupById, clientById } = useMasterData()
  const group = groupById[session.groupId]
  const members = (group?.memberIds || []).map((id) => clientById[id]).filter(Boolean)

  const [rows, setRows] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    find(COL.logs, [['sessionId', '==', session.id]]).then((logs) => {
      const byClient = Object.fromEntries(logs.map((l) => [l.clientId, l]))
      setRows(
        Object.fromEntries(
          members.map((m) => {
            const l = byClient[m.id]
            return [m.id, { logId: l?.id, attended: l ? l.attended : true, rpe: l?.rpe ?? '', notes: l?.notes ?? '' }]
          }),
        ),
      )
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.id])

  const setRow = (id, patch) => setRows((r) => ({ ...r, [id]: { ...r[id], ...patch } }))

  const save = async () => {
    setSaving(true)
    for (const m of members) {
      const r = rows[m.id]
      const data = {
        clientId: m.id,
        date: session.date,
        sessionId: session.id,
        groupId: session.groupId,
        focus: session.focus || '',
        attended: r.attended,
        rpe: r.rpe === '' ? '' : Number(r.rpe),
        notes: r.notes,
      }
      if (r.logId) await update(COL.logs, r.logId, data)
      else await create(COL.logs, data)
    }
    onClose()
  }

  return (
    <Modal
      wide
      title={`Registrar la sesión de ${group?.name || 'este grupo'}`}
      onClose={onClose}
      footer={
        <>
          <span className="spacer" />
          <button className="btn btn-secondary" onClick={onClose}>Cancelar</button>
          <button className="btn" onClick={save} disabled={!rows || saving}>
            {saving ? 'Guardando…' : 'Guardar registro'}
          </button>
        </>
      }
    >
      <p className="muted small">
        {longDate(session.date)}, de {session.start} a {session.end}.
        {session.focus ? ` Objetivo: ${session.focus}.` : ''}
      </p>
      {!members.length && <p className="muted">Este grupo todavía no tiene personas asignadas.</p>}
      {rows && members.length > 0 && (
        <div className="table-wrap">
          <table className="table-cards attendance-table">
            <thead>
              <tr>
                <th>Persona</th>
                <th>Asistió</th>
                <th title="Esfuerzo percibido 1–10">RPE</th>
                <th>Notas sobre cómo fue o molestias</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id} className={rows[m.id].attended ? '' : 'row-off'}>
                  <td className="card-title">
                    <span className="cell-name">{m.name}</span>
                    <InjuryTag client={m} />
                  </td>
                  <td data-label="Asistió">
                    <input type="checkbox" checked={rows[m.id].attended} onChange={(e) => setRow(m.id, { attended: e.target.checked })} />
                  </td>
                  <td data-label="RPE">
                    <select className="in-xs" value={rows[m.id].rpe} onChange={(e) => setRow(m.id, { rpe: e.target.value })}>
                      <option value="">–</option>
                      {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                        <option key={n} value={n}>{n}</option>
                      ))}
                    </select>
                  </td>
                  <td data-label="Notas" className="cell-stack">
                    <input value={rows[m.id].notes} onChange={(e) => setRow(m.id, { notes: e.target.value })} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Modal>
  )
}
