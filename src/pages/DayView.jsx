import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { PageHeader, Empty, plural, DateStrip, Stepper } from '../components/ui'
import { IconDay } from '../components/icons'
import SessionCard from '../components/SessionCard'
import SessionEditor from '../components/SessionEditor'
import AttendanceModal from '../components/AttendanceModal'
import { useCollection, useMasterData } from '../data/hooks'
import { COL } from '../data/db'
import { addDays, longDate, todayISO, byTime, startOfWeek, weekDays } from '../utils/dates'

export default function DayView() {
  const { date = todayISO() } = useParams()
  const navigate = useNavigate()
  const { groupById } = useMasterData()
  const { data, loading } = useCollection(COL.sessions, [['date', '==', date]])
  const sessions = [...data].sort(byTime)
  const monday = startOfWeek(date)
  const days = weekDays(monday)
  const { data: weekSessions } = useCollection(COL.sessions, [
    ['date', '>=', monday],
    ['date', '<=', days[6]],
  ])
  const marks = Object.fromEntries(weekSessions.map((s) => [s.date, true]))
  const [editing, setEditing] = useState(null)
  const [registering, setRegistering] = useState(null)

  const totalPeople = new Set(sessions.flatMap((s) => groupById[s.groupId]?.memberIds || [])).size
  const subtitle = loading
    ? 'Cargando sesiones'
    : sessions.length
      ? `${plural(sessions.length, 'sesión', 'sesiones')} con ${plural(totalPeople, 'persona', 'personas')} en total`
      : ''

  return (
    <div>
      <PageHeader title={longDate(date)} subtitle={subtitle} action={{ label: 'Nueva sesión', onClick: () => setEditing({ date }) }}>
        <Stepper
          onPrev={() => navigate(`/dia/${addDays(date, -1)}`)}
          onToday={() => navigate(`/dia/${todayISO()}`)}
          onNext={() => navigate(`/dia/${addDays(date, 1)}`)}
          todayLabel="Hoy"
          prevLabel="Día anterior"
          nextLabel="Día siguiente"
        />
        <Link className="btn btn-secondary" to={`/semana?d=${date}`}>Ver la semana</Link>
      </PageHeader>

      <DateStrip days={days} selected={date} today={todayISO()} marks={marks} onPick={(d) => navigate(`/dia/${d}`)} />

      {!loading && !sessions.length && (
        <Empty icon={IconDay} action={{ label: 'Programar una sesión', onClick: () => setEditing({ date }) }}>
          No hay ninguna sesión programada para este día.
        </Empty>
      )}

      <div className="session-list">
        {sessions.map((s) => (
          <SessionCard key={s.id} session={s} onEdit={setEditing} onRegister={setRegistering} />
        ))}
      </div>

      {editing && <SessionEditor session={editing} onClose={() => setEditing(null)} />}
      {registering && <AttendanceModal session={registering} onClose={() => setRegistering(null)} />}
    </div>
  )
}
