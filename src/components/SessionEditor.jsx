import { useMemo, useState } from 'react'
import { Modal, Field, confirmDelete } from './ui'
import { useMasterData, activeInjuries } from '../data/hooks'
import { COL, create, update, remove } from '../data/db'

// Crear / editar una sesión: fecha, hora, grupo y la lista de ejercicios.
export default function SessionEditor({ session, onClose }) {
  const { groups, exercises, exerciseById, clientById, groupById } = useMasterData()
  const isNew = !session.id

  const [form, setForm] = useState({
    date: session.date,
    start: session.start || '17:00',
    end: session.end || '18:00',
    groupId: session.groupId || groups[0]?.id || '',
    focus: session.focus || '',
    notes: session.notes || '',
    exercises: session.exercises ? session.exercises.map((e) => ({ ...e })) : [],
  })
  const [search, setSearch] = useState('')
  const [saving, setSaving] = useState(false)

  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const setRow = (i, patch) =>
    setForm((f) => ({ ...f, exercises: f.exercises.map((r, j) => (j === i ? { ...r, ...patch } : r)) }))
  const move = (i, dir) =>
    setForm((f) => {
      const list = [...f.exercises]
      const j = i + dir
      if (j < 0 || j >= list.length) return f
      ;[list[i], list[j]] = [list[j], list[i]]
      return { ...f, exercises: list }
    })
  const removeRow = (i) => setForm((f) => ({ ...f, exercises: f.exercises.filter((_, j) => j !== i) }))

  const addExercise = (ex) => {
    setForm((f) => ({
      ...f,
      exercises: [
        ...f.exercises,
        { exerciseId: ex.id, sets: ex.defaultSets || '', reps: ex.defaultReps || '', load: '', rest: '', notes: '' },
      ],
    }))
    setSearch('')
  }

  const quickCreate = async () => {
    const name = search.trim()
    if (!name) return
    const id = await create(COL.exercises, { name, category: 'Otro', material: '', description: '', defaultSets: '', defaultReps: '' })
    addExercise({ id, name })
  }

  const results = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return []
    return exercises
      .filter((e) => e.name.toLowerCase().includes(q) || (e.category || '').toLowerCase().includes(q))
      .slice(0, 8)
  }, [search, exercises])

  const group = groupById[form.groupId]
  const injured = (group?.memberIds || []).map((id) => clientById[id]).filter((c) => c && activeInjuries(c).length)

  const save = async () => {
    if (!form.groupId) return alert('Elige un grupo')
    setSaving(true)
    try {
      if (isNew) await create(COL.sessions, form)
      else await update(COL.sessions, session.id, form)
      onClose()
    } catch (e) {
      alert('No se pudo guardar: ' + e.message)
      setSaving(false)
    }
  }

  const del = async () => {
    if (!confirmDelete('esta sesión')) return
    await remove(COL.sessions, session.id)
    onClose()
  }

  const duplicate = async () => {
    const date = window.prompt('¿A qué fecha la copio? (AAAA-MM-DD)', form.date)
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return
    await create(COL.sessions, { ...form, date })
    onClose()
  }

  return (
    <Modal
      wide
      title={isNew ? 'Nueva sesión' : 'Editar sesión'}
      onClose={onClose}
      footer={
        <>
          {!isNew && (
            <>
              <button className="btn btn-danger" onClick={del}>Borrar</button>
              <button className="btn btn-secondary" onClick={duplicate}>Duplicar…</button>
            </>
          )}
          <span className="spacer" />
          <button className="btn btn-secondary" onClick={onClose}>Cancelar</button>
          <button className="btn" onClick={save} disabled={saving}>
            {saving ? 'Guardando…' : 'Guardar'}
          </button>
        </>
      }
    >
      <div className="grid-4">
        <Field label="Fecha">
          <input type="date" value={form.date} onChange={(e) => set({ date: e.target.value })} />
        </Field>
        <Field label="Inicio">
          <input type="time" value={form.start} onChange={(e) => set({ start: e.target.value })} />
        </Field>
        <Field label="Fin">
          <input type="time" value={form.end} onChange={(e) => set({ end: e.target.value })} />
        </Field>
        <Field label="Grupo">
          <select value={form.groupId} onChange={(e) => set({ groupId: e.target.value })}>
            {!groups.length && <option value="">Primero crea un grupo</option>}
            {groups.map((g) => (
              <option key={g.id} value={g.id}>{g.name}</option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Objetivo de la sesión">
        <input value={form.focus} placeholder="Por ejemplo, fuerza de tren inferior y core" onChange={(e) => set({ focus: e.target.value })} />
      </Field>

      {injured.length > 0 && (
        <div className="note note-injury">
          <strong>Hay personas lesionadas en este grupo</strong>
          {injured.map((c) =>
            activeInjuries(c).map((i) => (
              <p key={c.id + i.id}>
                {c.name}, {i.zone.toLowerCase()}{i.restrictions ? `: ${i.restrictions}` : ''}
              </p>
            )),
          )}
        </div>
      )}

      <h3 className="section-title">Ejercicios</h3>
      {form.exercises.length === 0 && <p className="muted small">Todavía no hay ejercicios en esta sesión. Búscalos en el campo de abajo para añadirlos.</p>}
      {form.exercises.length > 0 && (
        <div className="table-wrap">
          <table className="edit-table">
            <thead>
              <tr>
                <th>Ejercicio</th>
                <th>Series</th>
                <th>Reps o tiempo</th>
                <th>Carga</th>
                <th>Descanso</th>
                <th>Notas</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {form.exercises.map((r, i) => (
                <tr key={i}>
                  <td className="cell-name">{exerciseById[r.exerciseId]?.name || <span className="muted">Ejercicio borrado</span>}</td>
                  <td data-label="Series"><input className="in-xs" value={r.sets} onChange={(e) => setRow(i, { sets: e.target.value })} /></td>
                  <td data-label="Reps o tiempo"><input className="in-sm" value={r.reps} onChange={(e) => setRow(i, { reps: e.target.value })} /></td>
                  <td data-label="Carga"><input className="in-sm" value={r.load} onChange={(e) => setRow(i, { load: e.target.value })} /></td>
                  <td data-label="Descanso"><input className="in-sm" value={r.rest} onChange={(e) => setRow(i, { rest: e.target.value })} /></td>
                  <td data-label="Notas" className="cell-notes"><input value={r.notes} onChange={(e) => setRow(i, { notes: e.target.value })} /></td>
                  <td className="row-actions">
                    <button className="text-btn" onClick={() => move(i, -1)} disabled={i === 0}>Subir</button>
                    <button className="text-btn" onClick={() => move(i, 1)} disabled={i === form.exercises.length - 1}>Bajar</button>
                    <button className="text-btn danger" onClick={() => removeRow(i)}>Quitar</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="picker">
        <input
          value={search}
          placeholder="Buscar ejercicio para añadir, por nombre o categoría"
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && results[0]) addExercise(results[0])
          }}
        />
        {search.trim() && (
          <div className="picker-results">
            {results.map((ex) => (
              <button key={ex.id} className="picker-item" onClick={() => addExercise(ex)}>
                <span>{ex.name}</span>
                <span className="tag">{ex.category}</span>
              </button>
            ))}
            <button className="picker-item picker-create" onClick={quickCreate}>
              Crear «{search.trim()}» en la biblioteca
            </button>
          </div>
        )}
      </div>

      <Field label="Notas para la sesión">
        <textarea rows={2} value={form.notes} onChange={(e) => set({ notes: e.target.value })} />
      </Field>
    </Modal>
  )
}
