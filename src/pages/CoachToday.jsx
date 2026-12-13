import { useMemo, useState } from 'react'
import { PageHeader, Stepper, Empty, plural } from '../components/ui'
import { IconWeek } from '../components/icons'
import { WellnessSummary, AfterSummary, SeenButton, SeenNote, PersonRow } from '../components/checkins'
import PlanForm, { PlanView } from '../components/PlanForm'
import { useCollection, useMasterData } from '../data/hooks'
import { useUser } from '../auth/AuthGate'
import { COL } from '../data/db'
import { markWellnessSeen, markAfterSeen } from '../data/checkins'
import { addDays, longDate, todayISO } from '../utils/dates'
import { kindOf, REVIEWER_LABELS } from '../constants'

const byTime = (a, b) => (a.createdAt || 0) - (b.createdAt || 0)

// Lo que revisa cada uno: el entrenador de tenis ve solo a los jugadores de tenis y el
// cuestionario de tenis; el preparador ve a todos y el cuestionario de físico.
const SCOPE = {
  entrenador: { wellness: [['tennis', '==', true]], afterType: 'tenis', afterLabel: 'tenis', onlyTennis: true },
  preparador: { wellness: [], afterType: 'fisico', afterLabel: 'físico', onlyTennis: false },
}

// El día del entrenador de tenis o del preparador: lee el descanso de cada jugador y lo marca
// como leído, envía el plan del día y revisa cómo les ha ido el entrenamiento.
export default function CoachToday() {
  const user = useUser()
  const scope = SCOPE[user.role] || SCOPE.entrenador
  const { clients, groups, clientById } = useMasterData()
  const [date, setDate] = useState(todayISO())
  const [editingPlan, setEditingPlan] = useState(null) // {} para uno nuevo

  const wellness = useCollection(COL.wellness, [['date', '==', date], ...scope.wellness])
  const after = useCollection(COL.afterTraining, [['date', '==', date], ['type', '==', scope.afterType]])
  const plans = useCollection(COL.plans, [['date', '==', date]])

  const players = useMemo(
    () => clients.filter((c) => c.active !== false && (!scope.onlyTennis || kindOf(c) === 'jugador')),
    [clients, scope.onlyTennis],
  )

  // Primero lo que falta por leer, después lo ya leído; dentro de cada parte, por hora de respuesta
  const sortReview = (list, isSeen) => [...list].sort((a, b) => Number(Boolean(isSeen(a))) - Number(Boolean(isSeen(b))) || byTime(a, b))
  const mySeen = (w) => w.seenBy?.[user.role]
  const morning = sortReview(wellness.data, mySeen)
  const answered = new Set(wellness.data.map((w) => w.clientId))
  const missing = players.filter((p) => !answered.has(p.id))
  const unreadMorning = morning.filter((w) => !mySeen(w)).length
  // Lo que ya ha leído el otro (el preparador ve si lo ha leído el entrenador, y al revés)
  const others = Object.keys(REVIEWER_LABELS).filter((r) => r !== user.role)
  const postTennis = sortReview(after.data, (a) => a.seen)
  const unreadAfter = postTennis.filter((a) => !a.seen).length

  const recipientsLabel = (plan) => {
    const ids = plan.recipientIds || []
    if (players.length && players.every((p) => ids.includes(p.id))) return 'todos los jugadores'
    return ids.map((id) => clientById[id]?.name).filter(Boolean).join(', ')
  }

  const isToday = date === todayISO()

  return (
    <div>
      <PageHeader
        title={isToday ? 'Hoy' : longDate(date)}
        subtitle={isToday ? longDate(date) : undefined}
        action={{ label: 'Enviar plan del día', onClick: () => setEditingPlan({}) }}
      >
        <Stepper
          onPrev={() => setDate(addDays(date, -1))}
          onNext={() => setDate(addDays(date, 1))}
          onToday={() => setDate(todayISO())}
          todayLabel="Hoy"
          prevLabel="Día anterior"
          nextLabel="Día siguiente"
        />
      </PageHeader>

      <section className="review-section">
        <div className="section-head">
          <h2 className="section-title">Descanso</h2>
          <span className="muted small">
            {plural(morning.length, 'respuesta', 'respuestas')} de {players.length}
            {unreadMorning ? `, ${plural(unreadMorning, 'sin leer', 'sin leer')}` : ''}
          </span>
        </div>
        {morning.length > 0 ? (
          <ul className="review-list panel">
            {morning.map((w) => (
              <PersonRow
                key={w.id}
                client={clientById[w.clientId]}
                aside={<SeenButton seen={mySeen(w)} onToggle={(on) => markWellnessSeen(w, user, on)} />}
              >
                <WellnessSummary entry={w} />
                {others.map((r) => w.seenBy?.[r] && <SeenNote key={r} seen={w.seenBy[r]} who={r === 'entrenador' ? 'el entrenador de tenis' : 'el preparador físico'} />)}
              </PersonRow>
            ))}
          </ul>
        ) : (
          !wellness.loading && <p className="empty">Nadie ha respondido todavía el cuestionario de descanso.</p>
        )}
        {missing.length > 0 && morning.length > 0 && (
          <p className="muted small review-missing">Sin responder: {missing.map((p) => p.name).join(', ')}</p>
        )}
      </section>

      <section className="review-section">
        <div className="section-head">
          <h2 className="section-title">Plan del día</h2>
          {plans.data.length > 0 && (
            <button className="btn btn-secondary" onClick={() => setEditingPlan({})}>Enviar otro plan</button>
          )}
        </div>
        {plans.data.length > 0 ? (
          <div className="plan-list">
            {[...plans.data].sort((a, b) => (a.time || '').localeCompare(b.time || '') || byTime(a, b)).map((p) => (
              <PlanView
                key={p.id}
                plan={p}
                showAuthor={p.authorId !== user.uid}
                recipients={recipientsLabel(p)}
                onEdit={p.authorId === user.uid ? () => setEditingPlan(p) : undefined}
              />
            ))}
          </div>
        ) : (
          !plans.loading && (
            <Empty icon={IconWeek} action={{ label: 'Enviar el plan', onClick: () => setEditingPlan({}) }}>
              Todavía no has enviado el plan de este día. Tus jugadores lo verán en su pantalla de inicio.
            </Empty>
          )
        )}
      </section>

      <section className="review-section">
        <div className="section-head">
          <h2 className="section-title">Después del {scope.afterLabel}</h2>
          {postTennis.length > 0 && (
            <span className="muted small">
              {plural(postTennis.length, 'respuesta', 'respuestas')}
              {unreadAfter ? `, ${plural(unreadAfter, 'sin leer', 'sin leer')}` : ''}
            </span>
          )}
        </div>
        {postTennis.length > 0 ? (
          <ul className="review-list panel">
            {postTennis.map((a) => (
              <PersonRow key={a.id} client={clientById[a.clientId]} aside={<SeenButton seen={a.seen} onToggle={(on) => markAfterSeen(a, user, on)} />}>
                <AfterSummary entry={a} />
              </PersonRow>
            ))}
          </ul>
        ) : (
          !after.loading && <p className="empty">Nadie ha contado todavía cómo le ha ido el entrenamiento de {scope.afterLabel}.</p>
        )}
      </section>

      {editingPlan && (
        <PlanForm
          plan={editingPlan.id ? editingPlan : null}
          date={date}
          players={players}
          groups={groups}
          onClose={() => setEditingPlan(null)}
        />
      )}
    </div>
  )
}
