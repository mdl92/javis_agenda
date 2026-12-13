import { useState } from 'react'
import { Modal, Field, FilterChip, Swatch } from './ui'
import { useUser } from '../auth/AuthGate'
import { sendPlan, updatePlan, deletePlan } from '../data/checkins'
import { ROLES } from '../constants'

// Plan del día: se escribe una vez y se envía a uno, a varios o a un grupo entero.
// «players» son los jugadores que se pueden elegir; «groups» sirve para añadir grupos de golpe.
export default function PlanForm({ plan, date, players, groups, onClose }) {
  const user = useUser()
  const isNew = !plan?.id
  const [form, setForm] = useState(() => ({
    date: plan?.date || date,
    time: plan?.time || '',
    objectives: plan?.objectives || '',
    content: plan?.content || '',
    recipientIds: plan?.recipientIds || [],
  }))
  const [busy, setBusy] = useState(false)
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const picked = new Set(form.recipientIds)
  const playerIds = new Set(players.map((p) => p.id))

  const toggle = (id) => {
    const next = new Set(picked)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    set({ recipientIds: [...next] })
  }

  // Un grupo se marca entero o se desmarca entero (solo sus jugadores de tenis)
  const groupMembers = (g) => (g.memberIds || []).filter((id) => playerIds.has(id))
  const groupPicked = (g) => groupMembers(g).length > 0 && groupMembers(g).every((id) => picked.has(id))
  const toggleGroup = (g) => {
    const next = new Set(picked)
    const on = !groupPicked(g)
    groupMembers(g).forEach((id) => (on ? next.add(id) : next.delete(id)))
    set({ recipientIds: [...next] })
  }
  const allPicked = players.length > 0 && players.every((p) => picked.has(p.id))
  const usefulGroups = groups.filter((g) => groupMembers(g).length > 0)

  const valid = form.date && form.objectives.trim() && form.recipientIds.length

  const save = async () => {
    if (!valid) return
    setBusy(true)
    const data = { ...form, objectives: form.objectives.trim(), content: form.content.trim() }
    try {
      if (isNew) await sendPlan(data, user)
      else await updatePlan(plan.id, data)
      onClose()
    } catch {
      alert('No se ha podido enviar el plan. Revisa la conexión e inténtalo de nuevo.')
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!confirm('¿Borrar este plan? Los jugadores dejarán de verlo.')) return
    await deletePlan(plan.id)
    onClose()
  }

  return (
    <Modal
      title={isNew ? 'Enviar el plan del día' : 'Editar el plan'}
      onClose={onClose}
      wide
      footer={
        <>
          {!isNew && <button className="btn btn-danger" onClick={remove}>Borrar</button>}
          <span className="spacer" />
          <button className="btn btn-secondary" onClick={onClose}>Cancelar</button>
          <button className="btn" onClick={save} disabled={!valid || busy}>{busy ? 'Enviando…' : isNew ? 'Enviar' : 'Guardar'}</button>
        </>
      }
    >
      <div className="grid-2">
        <Field label="Día">
          <input type="date" value={form.date} onChange={(e) => set({ date: e.target.value })} />
        </Field>
        <Field label="Hora (opcional)">
          <input type="time" value={form.time} onChange={(e) => set({ time: e.target.value })} />
        </Field>
      </div>

      <div className="field">
        <span className="field-label">Para quién {form.recipientIds.length > 0 && <span className="muted">({form.recipientIds.length})</span>}</span>
        <div className="chips chips-wrap">
          <FilterChip active={allPicked} onChange={(on) => set({ recipientIds: on ? players.map((p) => p.id) : [] })}>Todos</FilterChip>
          {usefulGroups.map((g) => (
            <FilterChip key={g.id} active={groupPicked(g)} onChange={() => toggleGroup(g)}>
              <Swatch color={g.color} /> {g.name}
            </FilterChip>
          ))}
        </div>
        <div className="chips chips-wrap" style={{ marginTop: 8 }}>
          {players.map((p) => (
            <FilterChip key={p.id} active={picked.has(p.id)} onChange={() => toggle(p.id)}>{p.name}</FilterChip>
          ))}
        </div>
      </div>

      <Field label="Objetivos">
        <textarea rows={3} value={form.objectives} placeholder="Consistencia en el revés cruzado, subir a la red tras el saque" onChange={(e) => set({ objectives: e.target.value })} />
      </Field>
      <Field label="Contenido e indicaciones (opcional)">
        <textarea rows={4} value={form.content} placeholder="Ejercicios, series, material o lo que tengan que traer" onChange={(e) => set({ content: e.target.value })} />
      </Field>
    </Modal>
  )
}

// Un plan tal como lo ven el jugador y el entrenador
export function PlanView({ plan, recipients, onEdit, showAuthor }) {
  return (
    <article className="plan-view">
      <header className="plan-view-head">
        <div>
          {showAuthor && (
            <strong>
              {plan.authorName
                ? `${plan.authorName}, ${(ROLES[plan.authorRole] || '').toLowerCase()}`
                : `Tu ${(ROLES[plan.authorRole] || 'entrenador').toLowerCase()}`}
            </strong>
          )}
          {recipients && <span className="muted small">Para {recipients}</span>}
        </div>
        <div className="plan-view-side">
          {plan.time && <span className="plan-time">{plan.time}</span>}
          {onEdit && <button className="link-btn small" onClick={onEdit}>Editar</button>}
        </div>
      </header>
      <dl className="plan-fields">
        <dt>Objetivos</dt>
        <dd>{plan.objectives}</dd>
        {plan.content && (
          <>
            <dt>Contenido</dt>
            <dd>{plan.content}</dd>
          </>
        )}
      </dl>
    </article>
  )
}
