import { useState } from 'react'
import { Field, Modal, Avatar } from './ui'
import { IconThumb } from './icons'
import { WELLNESS_QUESTIONS, FEELING, RPE_LABELS, isWorrying } from '../constants'

// Escala de botones (del 1 al 5 o del 0 al 10) con las etiquetas de los extremos debajo
export function Scale({ label, value, onChange, from = 1, to = 5, low, high, hint }) {
  const values = Array.from({ length: to - from + 1 }, (_, i) => from + i)
  return (
    <div className="field scale">
      <span className="field-label">{label}</span>
      <div className={`scale-buttons ${to - from > 6 ? 'scale-wide' : ''}`} role="radiogroup" aria-label={label}>
        {values.map((v) => (
          <button key={v} type="button" role="radio" aria-checked={value === v} className={value === v ? 'active' : ''} onClick={() => onChange(v)}>
            {v}
          </button>
        ))}
      </div>
      <div className="scale-ends">
        <span>{low}</span>
        {hint && <strong>{hint}</strong>}
        <span>{high}</span>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Descanso (mañana)                                                   */
/* ------------------------------------------------------------------ */

export function WellnessForm({ initial, onSubmit, onCancel }) {
  const [a, setA] = useState(() => ({ sleepHours: '', comment: '', ...initial }))
  const [busy, setBusy] = useState(false)
  const set = (patch) => setA((x) => ({ ...x, ...patch }))
  const complete = a.sleepHours !== '' && WELLNESS_QUESTIONS.every((q) => a[q.key])

  const submit = async () => {
    if (!complete) return
    setBusy(true)
    try {
      const answers = { sleepHours: Number(a.sleepHours), comment: (a.comment || '').trim() }
      WELLNESS_QUESTIONS.forEach((q) => (answers[q.key] = a[q.key]))
      await onSubmit(answers)
    } catch {
      alert('No se ha podido enviar. Revisa la conexión e inténtalo de nuevo.')
      setBusy(false)
    }
  }

  return (
    <div className="checkin-form">
      <Field label="Horas de sueño">
        <input type="number" inputMode="decimal" min="0" max="16" step="0.5" value={a.sleepHours} placeholder="8" onChange={(e) => set({ sleepHours: e.target.value })} />
      </Field>
      {WELLNESS_QUESTIONS.map((q) => (
        <Scale key={q.key} label={q.label} low={q.low} high={q.high} value={a[q.key]} onChange={(v) => set({ [q.key]: v })} />
      ))}
      <Field label="Comentario (opcional)">
        <textarea rows={2} value={a.comment} placeholder="Algo que deban saber tus entrenadores" onChange={(e) => set({ comment: e.target.value })} />
      </Field>
      <div className="checkin-actions">
        {onCancel && <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancelar</button>}
        <button type="button" className="btn" onClick={submit} disabled={!complete || busy}>{busy ? 'Enviando…' : 'Enviar'}</button>
      </div>
    </div>
  )
}

// Resumen de las respuestas. Los valores preocupantes salen resaltados.
export function WellnessSummary({ entry }) {
  return (
    <div className="answers">
      <span className={`answer ${entry.sleepHours < 7 ? 'is-worrying' : ''}`}>
        <span className="answer-label">Sueño</span> {String(entry.sleepHours).replace('.', ',')} h
      </span>
      {WELLNESS_QUESTIONS.map((q) => (
        <span key={q.key} className={`answer ${isWorrying(q, entry[q.key]) ? 'is-worrying' : ''}`}>
          <span className="answer-label">{q.label}</span> {entry[q.key]}/5
        </span>
      ))}
      {entry.comment && <p className="answer-comment">{entry.comment}</p>}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Después de entrenar                                                 */
/* ------------------------------------------------------------------ */

export function AfterTrainingForm({ title, initial, onSubmit, onClose }) {
  const [a, setA] = useState(() => ({ rpe: undefined, minutes: '', feeling: undefined, pain: false, painZone: '', comment: '', ...initial }))
  const [busy, setBusy] = useState(false)
  const set = (patch) => setA((x) => ({ ...x, ...patch }))
  const complete = a.rpe !== undefined && a.feeling && (!a.pain || a.painZone.trim())

  const submit = async () => {
    if (!complete) return
    setBusy(true)
    try {
      await onSubmit({
        rpe: a.rpe,
        minutes: a.minutes === '' ? null : Number(a.minutes),
        feeling: a.feeling,
        pain: a.pain,
        painZone: a.pain ? a.painZone.trim() : '',
        comment: (a.comment || '').trim(),
      })
      onClose()
    } catch {
      alert('No se ha podido enviar. Revisa la conexión e inténtalo de nuevo.')
      setBusy(false)
    }
  }

  return (
    <Modal
      title={title}
      onClose={onClose}
      footer={
        <>
          <span className="spacer" />
          <button className="btn btn-secondary" onClick={onClose}>Cancelar</button>
          <button className="btn" onClick={submit} disabled={!complete || busy}>{busy ? 'Enviando…' : 'Enviar'}</button>
        </>
      }
    >
      <Scale label="Esfuerzo" from={0} to={10} low="Reposo" high="Máximo" value={a.rpe} onChange={(v) => set({ rpe: v })} hint={a.rpe !== undefined ? RPE_LABELS[a.rpe] : ''} />
      <Field label="Duración en minutos (opcional)">
        <input type="number" inputMode="numeric" min="0" step="5" value={a.minutes ?? ''} placeholder="90" onChange={(e) => set({ minutes: e.target.value })} />
      </Field>
      <Scale label={FEELING.label} low={FEELING.low} high={FEELING.high} value={a.feeling} onChange={(v) => set({ feeling: v })} />
      <label className="check-item">
        <input type="checkbox" checked={a.pain} onChange={(e) => set({ pain: e.target.checked })} />
        <span>Tengo alguna molestia</span>
      </label>
      {a.pain && (
        <Field label="¿Dónde?">
          <input value={a.painZone} placeholder="Hombro derecho, rodilla" onChange={(e) => set({ painZone: e.target.value })} />
        </Field>
      )}
      <Field label="Comentario (opcional)">
        <textarea rows={2} value={a.comment} onChange={(e) => set({ comment: e.target.value })} />
      </Field>
    </Modal>
  )
}

export function AfterSummary({ entry }) {
  return (
    <div className="answers">
      <span className={`answer ${entry.rpe >= 8 ? 'is-worrying' : ''}`}>
        <span className="answer-label">Esfuerzo</span> {entry.rpe}/10, {RPE_LABELS[entry.rpe]?.toLowerCase()}
      </span>
      {entry.minutes ? (
        <span className="answer"><span className="answer-label">Duración</span> {entry.minutes} min</span>
      ) : null}
      <span className={`answer ${isWorrying(FEELING, entry.feeling) ? 'is-worrying' : ''}`}>
        <span className="answer-label">Sensaciones</span> {entry.feeling}/5
      </span>
      {entry.pain && (
        <span className="answer is-worrying"><span className="answer-label">Molestia</span> {entry.painZone}</span>
      )}
      {entry.comment && <p className="answer-comment">{entry.comment}</p>}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Leído                                                               */
/* ------------------------------------------------------------------ */

const time = (at) => new Date(at).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })

// Botón del pulgar para el entrenador o el preparador
export function SeenButton({ seen, onToggle }) {
  const [busy, setBusy] = useState(false)
  const toggle = async () => {
    setBusy(true)
    try {
      await onToggle(!seen)
    } catch {
      alert('No se ha podido guardar. Revisa la conexión e inténtalo de nuevo.')
    }
    setBusy(false)
  }
  return (
    <button type="button" className={`seen-btn ${seen ? 'is-seen' : ''}`} onClick={toggle} disabled={busy} aria-pressed={Boolean(seen)} title={seen ? 'Quitar el leído' : 'Marcar como leído'}>
      <IconThumb size={19} />
      <span>{seen ? `Leído a las ${time(seen.at)}` : 'Marcar como leído'}</span>
    </button>
  )
}

// «Leído por Facu a las 8:15». Si quien lo ha leído no tiene nombre, se usa su papel.
export function SeenNote({ seen, who }) {
  return seen ? (
    <p className="seen-note is-seen">
      <IconThumb size={17} /> Leído por {seen.name || who} a las {time(seen.at)}
    </p>
  ) : (
    <p className="seen-note">Todavía no lo ha leído {who}.</p>
  )
}

// Fila de un jugador en las listas de revisión
export function PersonRow({ client, children, aside }) {
  return (
    <li className="review-row">
      <div className="review-who">
        <Avatar name={client?.name || '?'} size={34} />
        <strong>{client?.name || 'Ficha borrada'}</strong>
      </div>
      <div className="review-body">{children}</div>
      {aside && <div className="review-aside">{aside}</div>}
    </li>
  )
}
