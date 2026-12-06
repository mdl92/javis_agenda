import { useState } from 'react'
import { Modal, Field, InjuryTag } from './ui'
import { useMasterData } from '../data/hooks'
import { COL, create, update } from '../data/db'
import { deleteGroup } from '../data/actions'
import { GROUP_COLORS } from '../constants'

// Crear / editar grupo: nombre, color, descripción y personas.
export default function GroupForm({ group, onClose, onSaved, onDeleted }) {
  const { clients, groups } = useMasterData()
  const [form, setForm] = useState({
    name: group?.name || '',
    color: group?.color || GROUP_COLORS[groups.length % GROUP_COLORS.length],
    description: group?.description || '',
    memberIds: group?.memberIds || [],
  })
  const [filter, setFilter] = useState('')
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const toggle = (id) =>
    set({ memberIds: form.memberIds.includes(id) ? form.memberIds.filter((x) => x !== id) : [...form.memberIds, id] })

  const save = async () => {
    if (!form.name.trim()) return alert('Ponle un nombre al grupo')
    const data = { ...form, name: form.name.trim() }
    let id = group?.id
    if (id) await update(COL.groups, id, data)
    else id = await create(COL.groups, data)
    onClose()
    onSaved?.(id)
  }

  const visible = clients.filter((c) => c.active !== false && c.name.toLowerCase().includes(filter.toLowerCase()))

  return (
    <Modal
      title={group ? 'Editar grupo' : 'Nuevo grupo'}
      onClose={onClose}
      footer={
        <>
          {group && (
            <button
              className="btn btn-danger"
              onClick={async () => {
                if (await deleteGroup(group)) {
                  onClose()
                  onDeleted?.()
                }
              }}
            >
              Borrar
            </button>
          )}
          <span className="spacer" />
          <button className="btn btn-secondary" onClick={onClose}>Cancelar</button>
          <button className="btn" onClick={save}>Guardar</button>
        </>
      }
    >
      <Field label="Nombre">
        <input autoFocus value={form.name} placeholder="Por ejemplo, competición sub-16" onChange={(e) => set({ name: e.target.value })} />
      </Field>
      <Field label="Color">
        <div className="color-row">
          {GROUP_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              className={`color-option ${form.color === c ? 'is-selected' : ''}`}
              style={{ background: c }}
              onClick={() => set({ color: c })}
              aria-label={c}
            />
          ))}
        </div>
      </Field>
      <Field label="Descripción">
        <textarea rows={2} value={form.description} onChange={(e) => set({ description: e.target.value })} />
      </Field>

      <div className="field">
        <span className="field-label">Personas ({form.memberIds.length})</span>
        <input placeholder="Filtrar por nombre" value={filter} onChange={(e) => setFilter(e.target.value)} />
        <div className="check-list">
          {!clients.length && <p className="muted small">Primero añade clientes en el apartado Clientes.</p>}
          {visible.map((c) => (
            <label key={c.id} className="check-item">
              <input type="checkbox" checked={form.memberIds.includes(c.id)} onChange={() => toggle(c.id)} />
              <span>{c.name}</span>
              <InjuryTag client={c} />
            </label>
          ))}
        </div>
      </div>
    </Modal>
  )
}
