import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageHeader, DateStrip, Stepper, textOn } from '../components/ui'
import SessionEditor from '../components/SessionEditor'
import { useCollection, useMasterData, activeInjuries } from '../data/hooks'
import { COL, createMany, find } from '../data/db'
import { addDays, startOfWeek, todayISO, weekDays, weekdayShort, weekRangeLabel, fromISO } from '../utils/dates'

// Horas que se ven como mínimo; se amplían si alguna sesión cae fuera
const DEFAULT_FROM = 7
const DEFAULT_TO = 21

const pad = (n) => String(n).padStart(2, '0')
const toMin = (hhmm) => {
  const [h, m] = String(hhmm || '').split(':').map(Number)
  return Number.isFinite(h) ? h * 60 + (m || 0) : null
}

// Reparte las sesiones que se solapan en carriles, como en Google Calendar
function layoutDay(list) {
  const items = list
    .map((s) => {
      const a = toMin(s.start) ?? 0
      const end = toMin(s.end)
      return { s, a, b: end != null && end > a ? end : a + 60 }
    })
    .sort((x, y) => x.a - y.a || y.b - x.b)

  const out = []
  let cluster = []
  let clusterEnd = -1
  const flush = () => {
    const lanes = []
    cluster.forEach((it) => {
      let i = lanes.findIndex((end) => end <= it.a)
      if (i < 0) i = lanes.push(0) - 1
      lanes[i] = it.b
      it.lane = i
    })
    cluster.forEach((it) => out.push({ ...it, lanes: lanes.length }))
    cluster = []
    clusterEnd = -1
  }
  items.forEach((it) => {
    if (cluster.length && it.a >= clusterEnd) flush()
    cluster.push(it)
    clusterEnd = Math.max(clusterEnd, it.b)
  })
  if (cluster.length) flush()
  return out
}

// Mismo criterio que el CSS: móviles en vertical y en horizontal
function useIsMobile(query = '(max-width: 800px), (max-height: 520px) and (max-width: 1024px) and (orientation: landscape)') {
  const [match, setMatch] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const on = () => setMatch(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [query])
  return match
}

function useNowMinutes() {
  const get = () => {
    const d = new Date()
    return d.getHours() * 60 + d.getMinutes()
  }
  const [now, setNow] = useState(get)
  useEffect(() => {
    const t = setInterval(() => setNow(get()), 60_000)
    return () => clearInterval(t)
  }, [])
  return now
}

export default function WeekView() {
  const [params, setParams] = useSearchParams()
  const monday = startOfWeek(params.get('d') || todayISO())
  const sunday = addDays(monday, 6)
  const days = weekDays(monday)
  const today = todayISO()
  const now = useNowMinutes()
  const isMobile = useIsMobile()

  const { groupById, clientById, groups } = useMasterData()
  const { data: sessions, loading } = useCollection(COL.sessions, [
    ['date', '>=', monday],
    ['date', '<=', sunday],
  ])
  const [editing, setEditing] = useState(null)
  const [picked, setPicked] = useState(null)
  // En móvil se ve un solo día: el elegido en la tira, o hoy, o el lunes
  const selectedDay = picked && days.includes(picked) ? picked : days.includes(today) ? today : monday

  const byDay = useMemo(() => {
    const map = Object.fromEntries(days.map((d) => [d, []]))
    sessions.forEach((s) => map[s.date]?.push(s))
    return Object.fromEntries(Object.entries(map).map(([d, list]) => [d, layoutDay(list)]))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessions, monday])

  // Rango de horas visible. En escritorio, el mismo para toda la semana.
  // En móvil se ajusta a las sesiones del día elegido para no tener que bajar tanto.
  const { from, to } = useMemo(() => {
    if (isMobile) {
      const list = byDay[selectedDay]
      if (!list.length) return { from: 8, to: 20 }
      let from = Math.max(0, Math.floor(Math.min(...list.map((x) => x.a)) / 60) - 1)
      let to = Math.min(24, Math.ceil(Math.max(...list.map((x) => x.b)) / 60) + 1)
      if (to - from < 5) to = Math.min(24, from + 5)
      if (to - from < 5) from = Math.max(0, to - 5)
      return { from, to }
    }
    let from = DEFAULT_FROM
    let to = DEFAULT_TO
    Object.values(byDay).flat().forEach(({ a, b }) => {
      from = Math.min(from, Math.floor(a / 60))
      to = Math.max(to, Math.ceil(b / 60))
    })
    return { from: Math.max(0, from), to: Math.min(24, to) }
  }, [byDay, isMobile, selectedDay])
  const hours = Array.from({ length: to - from }, (_, i) => from + i)

  const goto = (iso) => setParams({ d: iso })

  // Pulsar en un hueco libre crea una sesión que empieza a esa hora
  const onSlot = (date, e) => {
    if (e.target !== e.currentTarget) return
    const r = e.currentTarget.getBoundingClientRect()
    const h = Math.min(23, from + Math.floor(((e.clientY - r.top) / r.height) * (to - from)))
    setEditing({ date, start: `${pad(h)}:00`, end: h < 23 ? `${pad(h + 1)}:00` : '23:59' })
  }

  const copyPreviousWeek = async () => {
    const prevMonday = addDays(monday, -7)
    const prev = await find(COL.sessions, [
      ['date', '>=', prevMonday],
      ['date', '<=', addDays(prevMonday, 6)],
    ])
    if (!prev.length) return alert('La semana anterior no tiene sesiones.')
    const msg = sessions.length
      ? `Esta semana ya tiene ${sessions.length} sesiones. Se AÑADIRÁN ${prev.length} más copiadas de la semana anterior. ¿Continuar?`
      : `Se copiarán ${prev.length} sesiones de la semana anterior. ¿Continuar?`
    if (!window.confirm(msg)) return
    await createMany(
      COL.sessions,
      prev.map(({ id, createdAt, updatedAt, ...s }) => ({ ...s, date: addDays(s.date, 7) })), // eslint-disable-line no-unused-vars
    )
  }

  const injuredCount = (groupId) =>
    (groupById[groupId]?.memberIds || []).filter((id) => activeInjuries(clientById[id]).length).length

  const showNow = days.includes(today) && now >= from * 60 && now < to * 60

  return (
    <div>
      <PageHeader
        title="Semana"
        subtitle={weekRangeLabel(monday)}
        action={{ label: 'Nueva sesión', onClick: () => setEditing({ date: selectedDay }) }}
      >
        <Stepper
          onPrev={() => goto(addDays(monday, -7))}
          onToday={() => goto(today)}
          onNext={() => goto(addDays(monday, 7))}
          todayLabel="Esta semana"
          prevLabel="Semana anterior"
          nextLabel="Semana siguiente"
        />
        <button className="btn btn-secondary" onClick={copyPreviousWeek} title="Copia todas las sesiones de la semana anterior a esta">
          Copiar semana anterior
        </button>
      </PageHeader>

      {!groups.length && (
        <div className="note">
          Para empezar, crea tus grupos en <Link to="/grupos">Grupos</Link> y tus ejercicios en <Link to="/ejercicios">Ejercicios</Link>.
        </div>
      )}

      <DateStrip
        className="mobile-only sticky-strip"
        days={days}
        today={today}
        selected={selectedDay}
        marks={Object.fromEntries(days.map((d) => [d, byDay[d].length > 0]))}
        onPick={setPicked}
      />

      <div className={`timegrid ${loading ? 'is-loading' : ''}`} style={{ '--rows': hours.length }}>
        <div className="tg-head">
          <div className="tg-corner" />
          {days.map((d) => (
            <Link
              key={d}
              to={`/dia/${d}`}
              className={`tg-dayhead ${d === today ? 'is-today' : ''}`}
              title="Ver el día completo"
            >
              <span className="tg-wd">{weekdayShort(d)}</span>
              <span className="tg-num">{fromISO(d).getDate()}</span>
            </Link>
          ))}
        </div>

        <div className="tg-body">
          <div className="tg-times" aria-hidden="true">
            {hours.map((h) => (
              <span key={h} className="tg-time">{h === from ? '' : `${pad(h)}:00`}</span>
            ))}
          </div>

          {days.map((d) => (
            <div
              key={d}
              className={`tg-day ${d === selectedDay ? 'is-picked' : ''} ${d === today ? 'is-today' : ''}`}
              onClick={(e) => onSlot(d, e)}
              title="Pulsa en una hora libre para añadir una sesión"
            >
              {byDay[d].map(({ s, a, b, lane, lanes }) => {
                const g = groupById[s.groupId]
                const color = g?.color || '#b8a9ae'
                const inj = injuredCount(s.groupId)
                const short = b - a < 50
                return (
                  <button
                    key={s.id}
                    className={`tg-event ${short ? 'is-short' : ''}`}
                    style={{
                      top: `calc(var(--hour) * ${(a - from * 60) / 60})`,
                      height: `calc(var(--hour) * ${(b - a) / 60} - 3px)`,
                      left: `calc(${(lane / lanes) * 100}% + 3px)`,
                      width: `calc(${100 / lanes}% - 6px)`,
                      background: color,
                      color: textOn(color),
                    }}
                    onClick={() => setEditing(s)}
                    title={`${g?.name || 'Grupo borrado'}, de ${s.start} a ${s.end}${s.focus ? `. ${s.focus}` : ''}`}
                  >
                    <span className="ev-name">{g?.name || 'Grupo borrado'}</span>
                    <span className="ev-time">{s.start} a {s.end}</span>
                    {!short && s.focus && <span className="ev-focus">{s.focus}</span>}
                    {!short && inj > 0 && (
                      <span className="ev-injury">{inj === 1 ? '1 persona lesionada' : `${inj} personas lesionadas`}</span>
                    )}
                  </button>
                )
              })}

              {showNow && d === today && (
                <div className="tg-now" style={{ top: `calc(var(--hour) * ${(now - from * 60) / 60})` }} aria-hidden="true" />
              )}
            </div>
          ))}
        </div>
      </div>

      {editing && <SessionEditor session={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}
