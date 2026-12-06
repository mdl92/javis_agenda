// Utilidades de fechas. Guardamos las fechas como texto 'YYYY-MM-DD'
// (fácil de ordenar y consultar en Firestore, sin líos de zona horaria).

const pad = (n) => String(n).padStart(2, '0')

export function toISO(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function fromISO(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function todayISO() {
  return toISO(new Date())
}

export function addDays(iso, days) {
  const d = fromISO(iso)
  d.setDate(d.getDate() + days)
  return toISO(d)
}

// Lunes de la semana de la fecha dada
export function startOfWeek(iso) {
  const d = fromISO(iso)
  const day = (d.getDay() + 6) % 7 // 0 = lunes
  d.setDate(d.getDate() - day)
  return toISO(d)
}

export function weekDays(mondayISO) {
  return Array.from({ length: 7 }, (_, i) => addDays(mondayISO, i))
}

const fmt = (opts) => new Intl.DateTimeFormat('es-ES', opts)

export function weekdayShort(iso) {
  return fmt({ weekday: 'short' }).format(fromISO(iso)).replace('.', '')
}

export function weekdayLong(iso) {
  const s = fmt({ weekday: 'long' }).format(fromISO(iso))
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export function dayMonth(iso) {
  return fmt({ day: 'numeric', month: 'short' }).format(fromISO(iso)).replace('.', '')
}

export function longDate(iso) {
  const s = fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(fromISO(iso))
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export function shortDate(iso) {
  if (!iso) return ''
  return fmt({ day: '2-digit', month: '2-digit', year: 'numeric' }).format(fromISO(iso))
}

export function weekRangeLabel(mondayISO) {
  const sunday = addDays(mondayISO, 6)
  const a = fromISO(mondayISO)
  const b = fromISO(sunday)
  const month = (d) => fmt({ month: 'long' }).format(d)
  if (a.getMonth() === b.getMonth()) {
    return `${a.getDate()} – ${b.getDate()} de ${month(b)} ${b.getFullYear()}`
  }
  return `${a.getDate()} ${month(a)} – ${b.getDate()} ${month(b)} ${b.getFullYear()}`
}

export function byTime(a, b) {
  return (a.date || '').localeCompare(b.date || '') || (a.start || '').localeCompare(b.start || '')
}
