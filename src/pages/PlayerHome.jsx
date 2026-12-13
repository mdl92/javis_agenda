import { useState } from 'react'
import { PageHeader } from '../components/ui'
import { WellnessForm, WellnessSummary, AfterTrainingForm, AfterSummary, SeenNote } from '../components/checkins'
import { PlanView } from '../components/PlanForm'
import { useCollection, useDoc } from '../data/hooks'
import { useUser } from '../auth/AuthGate'
import { COL } from '../data/db'
import { saveWellness, saveAfterTraining, wellnessId, afterId } from '../data/checkins'
import { longDate, todayISO } from '../utils/dates'
import { kindOf, TRAINING_TYPES, ACTIVE_REVIEWERS } from '../constants'

// Inicio del jugador: por la mañana cuenta cómo ha descansado, ve las instrucciones
// de sus entrenadores y, al terminar, cuenta cómo le ha ido cada entrenamiento.
export default function PlayerHome() {
  const { clientId } = useUser()
  const today = todayISO()
  const { data: client, error } = useDoc(COL.clients, clientId)

  if (!clientId || error || client === null) {
    return (
      <div>
        <PageHeader title="Tu día" />
        <p className="muted">Tu cuenta no está unida a ninguna ficha de jugador. Avisa a tu entrenador para que lo revise.</p>
      </div>
    )
  }
  if (client === undefined) return <p className="muted">Cargando…</p>

  return <PlayerDay client={client} today={today} />
}

function PlayerDay({ client, today }) {
  const isTennis = kindOf(client) === 'jugador'
  const { data: wellness } = useDoc(COL.wellness, wellnessId(client.id, today))
  const plans = useCollection(COL.plans, [['recipientIds', 'array-contains', client.id], ['date', '==', today]])
  const [editingWellness, setEditingWellness] = useState(false)

  const reviewers = (isTennis ? [['entrenador', 'tu entrenador de tenis'], ['preparador', 'tu preparador físico']] : [['preparador', 'tu preparador físico']])
    .filter(([role]) => ACTIVE_REVIEWERS.includes(role))
  const types = isTennis ? ['tenis', 'fisico'] : ['fisico']
  const sortedPlans = [...plans.data].sort((a, b) => (a.time || '99').localeCompare(b.time || '99'))

  return (
    <div className="player-day">
      <PageHeader title="Tu día" subtitle={longDate(today)} />

      <section className="review-section">
        <h2 className="section-title">¿Cómo has descansado?</h2>
        {wellness === undefined ? null : !wellness || editingWellness ? (
          <div className="panel panel-pad">
            <WellnessForm
              initial={wellness || undefined}
              onCancel={wellness ? () => setEditingWellness(false) : undefined}
              onSubmit={async (answers) => {
                await saveWellness(client, today, answers)
                setEditingWellness(false)
              }}
            />
          </div>
        ) : (
          <div className="player-answer">
            <WellnessSummary entry={wellness} />
            {reviewers.map(([role, who]) => (
              <SeenNote key={role} seen={wellness.seenBy?.[role]} who={who} />
            ))}
            <button className="link-btn small" onClick={() => setEditingWellness(true)}>Cambiar las respuestas</button>
          </div>
        )}
      </section>

      <section className="review-section">
        <h2 className="section-title">Instrucciones de hoy</h2>
        {sortedPlans.length > 0 ? (
          <div className="plan-list">
            {sortedPlans.map((p) => <PlanView key={p.id} plan={p} showAuthor />)}
          </div>
        ) : (
          !plans.loading && <p className="empty">Tus entrenadores todavía no han enviado instrucciones para hoy.</p>
        )}
      </section>

      <section className="review-section">
        <h2 className="section-title">Después de entrenar</h2>
        <div className="after-list">
          {types.map((type) => <AfterTraining key={type} client={client} today={today} type={type} />)}
        </div>
      </section>
    </div>
  )
}

function AfterTraining({ client, today, type }) {
  const { data: entry } = useDoc(COL.afterTraining, afterId(client.id, today, type))
  const [open, setOpen] = useState(false)
  const t = TRAINING_TYPES[type]
  if (entry === undefined) return null

  return (
    <div className="after-item">
      <div className="after-item-head">
        <h3>{t.label}</h3>
        <button className={entry ? 'link-btn small' : 'btn btn-secondary'} onClick={() => setOpen(true)}>
          {entry ? 'Cambiar' : 'Contar cómo ha ido'}
        </button>
      </div>
      {entry ? (
        <>
          <AfterSummary entry={entry} />
          {ACTIVE_REVIEWERS.includes(t.reviewer) && <SeenNote seen={entry.seen} who={t.reviewerLabel} />}
        </>
      ) : (
        <p className="muted small">Rellénalo cuando termines el entrenamiento de {t.label.toLowerCase()}.</p>
      )}
      {open && (
        <AfterTrainingForm
          title={`Entrenamiento de ${t.label.toLowerCase()}`}
          initial={entry || undefined}
          onClose={() => setOpen(false)}
          onSubmit={(answers) => saveAfterTraining(client, today, type, answers)}
        />
      )}
    </div>
  )
}
