import { useState } from 'react'
import { Modal, Field } from './ui'
import { COL, create, update } from '../data/db'
import { useMasterData } from '../data/hooks'
import { deleteClient } from '../data/actions'

const EMPTY = { name: '', phone: '', email: '', birthDate: '', level: '', notes: '', active: true }

export default function ClientForm({ client, onClose, onSaved, onDeleted }) {
  const { groups } = useMasterData()
  const [form, setForm] = useState({ ...EMPTY, ...client })
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const isNew = !client?.id

  const save = async () => {
    if (!form.name.trim()) return alert('Escribe el nombre')
    const { id, createdAt, updatedAt, injuries, ...data } = form // eslint-disable-line no-unused-vars
    data.name = data.name.trim()
    let newId = client?.id
    if (isNew) newId = await create(COL.clients, { ...data, injuries: [] })
    else await update(COL.clients, client.id, data)
    onClose()
    onSaved?.(newId)
  }

  return (
    <Modal
      title={isNew ? 'Nuevo cliente / jugador' : 'Editar datos'}
      onClose={onClose}
      footer={
        <>
          {!isNew && (
            <button
              className="btn btn-danger"
              onClick={async () => {
                if (await deleteClient(client, groups)) {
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
      <Field label="Nombre y apellidos">
        <input autoFocus value={form.name} onChange={(e) => set({ name: e.target.value })} />
      </Field>
      <div className="grid-2">
        <Field label="Teléfono">
          <input value={form.phone} onChange={(e) => set({ phone: e.target.value })} />
        </Field>
        <Field label="Email">
          <input type="email" value={form.email} onChange={(e) => set({ email: e.target.value })} />
        </Field>
      </div>
      <div className="grid-2">
        <Field label="Fecha de nacimiento">
          <input type="date" value={form.birthDate} onChange={(e) => set({ birthDate: e.target.value })} />
        </Field>
        <Field label="Nivel / categoría">
          <input value={form.level} placeholder="Competición, adulto, infantil" onChange={(e) => set({ level: e.target.value })} />
        </Field>
      </div>
      <Field label="Notas">
        <textarea rows={3} value={form.notes} placeholder="Objetivos, historial y observaciones" onChange={(e) => set({ notes: e.target.value })} />
      </Field>
      {!isNew && (
        <label className="check-item">
          <input type="checkbox" checked={form.active !== false} onChange={(e) => set({ active: e.target.checked })} />
          <span>Activo (desmárcalo si ya no entrena, sin perder su historial)</span>
        </label>
      )}
    </Modal>
  )
}
