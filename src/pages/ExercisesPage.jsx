import { useMemo, useState } from 'react'
import { PageHeader, Modal, Field, Empty, plural, RowActions, SearchInput, FilterChip } from '../components/ui'
import { IconDumbbell } from '../components/icons'
import { deleteExercise } from '../data/actions'
import { useMasterData } from '../data/hooks'
import { COL, create, update } from '../data/db'
import { EXERCISE_CATEGORIES } from '../constants'

const EMPTY = { name: '', category: 'Fuerza', material: '', description: '', videoUrl: '', defaultSets: '', defaultReps: '' }

export default function ExercisesPage() {
  const { exercises, loading } = useMasterData()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [editing, setEditing] = useState(null)

  const filtered = useMemo(
    () =>
      exercises.filter(
        (e) =>
          (!cat || e.category === cat) &&
          (!q ||
            e.name.toLowerCase().includes(q.toLowerCase()) ||
            (e.material || '').toLowerCase().includes(q.toLowerCase())),
      ),
    [exercises, q, cat],
  )

  // Solo se ofrecen como filtro las categorías que tienen algún ejercicio
  const usedCategories = useMemo(() => {
    const used = new Set(exercises.map((e) => e.category || 'Otro'))
    return [...EXERCISE_CATEGORIES.filter((c) => used.has(c)), ...[...used].filter((c) => !EXERCISE_CATEGORIES.includes(c))]
  }, [exercises])

  const grouped = useMemo(() => {
    const map = {}
    filtered.forEach((e) => (map[e.category || 'Otro'] ||= []).push(e))
    return EXERCISE_CATEGORIES.filter((c) => map[c]).map((c) => [c, map[c]])
      .concat(Object.keys(map).filter((c) => !EXERCISE_CATEGORIES.includes(c)).map((c) => [c, map[c]]))
  }, [filtered])

  return (
    <div>
      <PageHeader
        title="Ejercicios"
        subtitle={`La biblioteca tiene ${plural(exercises.length, 'ejercicio', 'ejercicios')}.`}
        action={{ label: 'Nuevo ejercicio', onClick: () => setEditing(EMPTY) }}
      />

      <div className="toolbar">
        <SearchInput placeholder="Buscar por nombre o material" value={q} onChange={setQ} />
        {usedCategories.length > 1 && (
          <div className="chips chips-scroll" role="group" aria-label="Filtrar por categoría">
            <FilterChip active={!cat} onChange={() => setCat('')}>Todas</FilterChip>
            {usedCategories.map((c) => (
              <FilterChip key={c} active={cat === c} onChange={(on) => setCat(on ? c : '')}>{c}</FilterChip>
            ))}
          </div>
        )}
      </div>

      {!loading && !filtered.length && (
        q || cat ? (
          <Empty>Ningún ejercicio coincide con la búsqueda.</Empty>
        ) : (
          <Empty icon={IconDumbbell} action={{ label: 'Añadir el primer ejercicio', onClick: () => setEditing(EMPTY) }}>
            Todavía no hay ejercicios en la biblioteca.
          </Empty>
        )
      )}

      {filtered.length > 0 && (
        <div className="table-wrap panel">
          <table className="clickable table-cards">
            <thead>
              <tr>
                <th>Ejercicio</th>
                <th>Dosis por defecto</th>
                <th>Material</th>
                <th>Descripción</th>
                <th><span className="sr-only">Acciones</span></th>
              </tr>
            </thead>
            {grouped.map(([category, list]) => (
              <tbody key={category}>
                <tr className="group-row-title">
                  <td colSpan={5}>{category} ({list.length})</td>
                </tr>
                {list.map((e) => (
                  <tr key={e.id} onClick={() => setEditing(e)}>
                    <td className="cell-name card-title">{e.name}</td>
                    <td data-label="Dosis">{e.defaultSets || e.defaultReps ? `${e.defaultSets || '?'} × ${e.defaultReps || '?'}` : ''}</td>
                    <td data-label="Material" className="muted">{e.material}</td>
                    <td data-label="Descripción" className="muted small">
                      {e.description}
                      {e.videoUrl && /^https?:\/\//.test(e.videoUrl) && (
                        <>
                          {e.description ? ' ' : ''}
                          <a href={e.videoUrl} target="_blank" rel="noreferrer" onClick={(ev) => ev.stopPropagation()}>Ver vídeo</a>
                        </>
                      )}
                    </td>
                    <td className="cell-actions">
                      <RowActions name={e.name} onEdit={() => setEditing(e)} onDelete={() => deleteExercise(e)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
      )}

      {editing && <ExerciseForm exercise={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}

function ExerciseForm({ exercise, onClose }) {
  const [form, setForm] = useState({ ...EMPTY, ...exercise })
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const isNew = !exercise.id

  const save = async () => {
    if (!form.name.trim()) return alert('El ejercicio necesita un nombre')
    const { id, createdAt, updatedAt, ...data } = form // eslint-disable-line no-unused-vars
    data.name = data.name.trim()
    if (isNew) await create(COL.exercises, data)
    else await update(COL.exercises, exercise.id, data)
    onClose()
  }

  const del = async () => {
    if (await deleteExercise(exercise)) onClose()
  }

  return (
    <Modal
      title={isNew ? 'Nuevo ejercicio' : 'Editar ejercicio'}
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
      <Field label="Nombre">
        <input autoFocus value={form.name} onChange={(e) => set({ name: e.target.value })} />
      </Field>
      <div className="grid-2">
        <Field label="Categoría">
          <select value={form.category} onChange={(e) => set({ category: e.target.value })}>
            {EXERCISE_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="Material">
          <input value={form.material} placeholder="Kettlebell, banda, conos" onChange={(e) => set({ material: e.target.value })} />
        </Field>
      </div>
      <div className="grid-2">
        <Field label="Series por defecto">
          <input value={form.defaultSets} onChange={(e) => set({ defaultSets: e.target.value })} />
        </Field>
        <Field label="Reps / tiempo por defecto" hint="Se rellenan solas al añadirlo a una sesión">
          <input value={form.defaultReps} placeholder="10, 30 s, 8 por lado" onChange={(e) => set({ defaultReps: e.target.value })} />
        </Field>
      </div>
      <Field label="Descripción / técnica">
        <textarea rows={3} value={form.description} onChange={(e) => set({ description: e.target.value })} />
      </Field>
      <Field label="Enlace a vídeo (opcional)">
        <input value={form.videoUrl} placeholder="https://" onChange={(e) => set({ videoUrl: e.target.value })} />
      </Field>
      {form.videoUrl && /^https?:\/\//.test(form.videoUrl) && (
        <a href={form.videoUrl} target="_blank" rel="noreferrer" className="small">Abrir el vídeo en otra pestaña</a>
      )}
    </Modal>
  )
}
