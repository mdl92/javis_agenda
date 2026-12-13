import { useState } from 'react'
import { Modal, Field } from './ui'
import { COL, create, update, isDemo } from '../data/db'
import { useMasterData } from '../data/hooks'
import { deleteClient } from '../data/actions'
import { grantAccess, resendAccess, revokeAccess, accountError } from '../data/accounts'
import { useUser } from '../auth/AuthGate'
import { CLIENT_KINDS, kindOf } from '../constants'

const EMPTY = { name: '', phone: '', email: '', birthDate: '', level: '', notes: '', active: true }
const validEmail = (e) => /^\S+@\S+\.\S+$/.test(e)

// Ficha de jugador (tenis y físico) o de cliente (solo físico).
// El preparador puede crear las dos; el entrenador de tenis, solo jugadores.
// Si la ficha nueva lleva email, se le da acceso a la app y le llega un correo para entrar.
export default function ClientForm({ client, onClose, onSaved, onDeleted }) {
  const { groups } = useMasterData()
  const { role, uid } = useUser()
  const isNew = !client?.id
  const canChooseKind = role === 'preparador'
  const [form, setForm] = useState({ ...EMPTY, ...client, kind: isNew ? 'jugador' : kindOf(client) })
  const [busy, setBusy] = useState(false)
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const hasAccess = Boolean(client?.accountUid)

  const save = async () => {
    if (!form.name.trim()) return alert('Escribe el nombre')
    const email = (form.email || '').trim().toLowerCase()
    if (email && !validEmail(email)) return alert('El email no es válido')
    setBusy(true)
    const { id, createdAt, updatedAt, injuries, accountUid, accountEmail, ...data } = form // eslint-disable-line no-unused-vars
    data.name = data.name.trim()
    data.email = email
    if (!canChooseKind) data.kind = 'jugador'
    let newId = client?.id
    try {
      if (isNew) newId = await create(COL.clients, { ...data, injuries: [] })
      else await update(COL.clients, client.id, data)
    } catch (err) {
      setBusy(false)
      return alert(accountError(err))
    }
    if (isNew && email) {
      try {
        await grantAccess({ id: newId, name: data.name }, email, uid)
        alert(isDemo ? 'Ficha creada con acceso a la app (en modo demo no se envían correos).' : `Ficha creada. Le hemos enviado a ${email} un correo para que elija su contraseña y entre en la app.`)
      } catch (err) {
        alert(`La ficha se ha guardado, pero no se ha podido dar acceso a la app: ${accountError(err)}`)
      }
    }
    onClose()
    onSaved?.(newId)
  }

  const give = async () => {
    const email = (form.email || '').trim().toLowerCase()
    if (!validEmail(email)) return alert('Escribe primero un email válido')
    setBusy(true)
    try {
      await update(COL.clients, client.id, { email })
      await grantAccess({ id: client.id, name: form.name.trim() || client.name }, email, uid)
      alert(isDemo ? 'Acceso creado (en modo demo no se envían correos).' : `Le hemos enviado a ${email} un correo para que elija su contraseña y entre en la app.`)
      onClose()
    } catch (err) {
      alert(accountError(err))
      setBusy(false)
    }
  }

  const resend = async () => {
    try {
      await resendAccess(client.accountEmail)
      alert(`Hemos vuelto a enviar el correo de acceso a ${client.accountEmail}.`)
    } catch (err) {
      alert(accountError(err))
    }
  }

  const revoke = async () => {
    if (!confirm(`¿Quitar el acceso a la app a ${client.name}? Su ficha y su historial se mantienen.`)) return
    try {
      await revokeAccess(client)
      onClose()
    } catch (err) {
      alert(accountError(err))
    }
  }

  return (
    <Modal
      title={isNew ? (canChooseKind ? 'Nueva ficha' : 'Nuevo jugador') : 'Editar datos'}
      onClose={onClose}
      footer={
        <>
          {!isNew && role === 'preparador' && (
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
          <button className="btn" onClick={save} disabled={busy}>{busy ? 'Guardando…' : 'Guardar'}</button>
        </>
      }
    >
      {canChooseKind && (
        <Field label="Tipo">
          <div className="segmented segmented-block" role="radiogroup">
            {Object.entries(CLIENT_KINDS).map(([value, label]) => (
              <button key={value} type="button" role="radio" aria-checked={form.kind === value} className={form.kind === value ? 'active' : ''} onClick={() => set({ kind: value })}>
                {label}
              </button>
            ))}
          </div>
        </Field>
      )}
      <Field label="Nombre y apellidos">
        <input autoFocus value={form.name} onChange={(e) => set({ name: e.target.value })} />
      </Field>
      <div className="grid-2">
        <Field label="Teléfono">
          <input value={form.phone} onChange={(e) => set({ phone: e.target.value })} />
        </Field>
        <Field label="Email" hint={isNew ? 'Si lo pones, le llegará un correo para entrar en la app.' : hasAccess ? 'Cambiarlo aquí no cambia el email con el que entra.' : undefined}>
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
      {!isNew && (
        <div className="access-box">
          <h3>Acceso a la app</h3>
          {hasAccess ? (
            <>
              <p className="muted small">Entra con {client.accountEmail}.</p>
              <div className="account-actions">
                {!isDemo && <button type="button" className="link-btn small" onClick={resend}>Reenviar el correo de acceso</button>}
                <button type="button" className="link-btn small danger-link" onClick={revoke}>Quitar el acceso</button>
              </div>
            </>
          ) : (
            <>
              <p className="muted small">Todavía no puede entrar en la app. Le llegará un correo al email de arriba para elegir su contraseña.</p>
              <button type="button" className="btn btn-secondary" onClick={give} disabled={busy}>Darle acceso</button>
            </>
          )}
        </div>
      )}
    </Modal>
  )
}
