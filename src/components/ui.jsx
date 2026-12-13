import { useEffect } from 'react'
import { activeInjuries } from '../data/hooks'
import { fromISO, weekdayShort } from '../utils/dates'
import { IconCheck, IconChevronLeft, IconChevronRight, IconEdit, IconPlus, IconSearch, IconTrash } from './icons'

export function Modal({ title, onClose, children, footer, wide }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true">
        <header className="modal-header">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Cerrar">
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </header>
        <div className="modal-body">{children}</div>
        {footer && <footer className="modal-footer">{footer}</footer>}
      </div>
    </div>
  )
}

export function Field({ label, children, hint }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  )
}

// Pequeño cuadrado con el color del grupo
export function Swatch({ color }) {
  return <span className="swatch" style={{ background: color || '#b8a9ae' }} />
}

// Etiqueta de lesión: "Lesión en hombro derecho"
export function InjuryTag({ client }) {
  const injuries = activeInjuries(client)
  if (!injuries.length) return null
  const title = injuries
    .map((i) => `${i.zone}: ${i.description}${i.restrictions ? `. ${i.restrictions}` : ''}`)
    .join('\n')
  return (
    <span className="injury-tag" title={title}>
      Lesión en {injuries.map((i) => i.zone.toLowerCase()).join(' y ')}
    </span>
  )
}

// Mensaje de lista vacía, con icono y botón para crear si se indica
export function Empty({ children, icon: Icon, action }) {
  if (!Icon && !action) return <p className="empty">{children}</p>
  return (
    <div className="empty empty-rich">
      {Icon && (
        <span className="empty-icon">
          <Icon size={26} />
        </span>
      )}
      <p>{children}</p>
      {action && (
        <button className="btn btn-secondary" onClick={action.onClick}>
          <IconPlus size={18} /> {action.label}
        </button>
      )}
    </div>
  )
}

// Cabecera de página. "action" es la acción principal (crear): en escritorio es un botón
// junto al título y en móvil un botón redondo flotante sobre la barra de pestañas.
export function PageHeader({ title, subtitle, children, action, lead }) {
  return (
    <div className="page-header">
      <div className="page-title">
        {lead}
        <div>
          <h1>{title}</h1>
          {subtitle && <p className="subtitle">{subtitle}</p>}
        </div>
      </div>
      {(children || action) && (
        <div className="page-actions">
          {children}
          {action && (
            <>
              <button className="btn page-primary" onClick={action.onClick}>
                <IconPlus size={18} /> {action.label}
              </button>
              <button className="fab" onClick={action.onClick} aria-label={action.label} title={action.label}>
                <IconPlus size={26} />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}

// Buscador con lupa
export function SearchInput({ value, onChange, placeholder }) {
  return (
    <label className="search">
      <IconSearch size={18} />
      <input type="search" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  )
}

// Filtro que se activa y desactiva (sustituye a una casilla de marcar)
export function FilterChip({ active, onChange, children }) {
  return (
    <button type="button" className={`chip ${active ? 'is-active' : ''}`} aria-pressed={active} onClick={() => onChange(!active)}>
      {active && <IconCheck size={16} />}
      {children}
    </button>
  )
}

// Texto oscuro sobre colores claros y blanco sobre oscuros
export function textOn(hex) {
  const n = parseInt(String(hex || '').replace('#', ''), 16)
  if (Number.isNaN(n)) return '#fff'
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255
  return lum > 0.55 ? '#3a2029' : '#fff'
}

const AVATAR_COLORS = ['#8D214C', '#DF824D', '#E2B95B', '#442532', '#8FAE6B', '#C2627F']

// Círculo con las iniciales. Sin color, se elige uno de la paleta a partir del nombre.
export function Avatar({ name = '', color, size = 36 }) {
  // Solo palabras que empiezan por letra: «Hugo (individual)» da «HI», no «H(»
  const initials = (name.match(/\p{L}+/gu) || []).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?'
  let bg = color
  if (!bg) {
    let h = 0
    for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0
    bg = AVATAR_COLORS[h % AVATAR_COLORS.length]
  }
  return (
    <span className="avatar" aria-hidden="true" style={{ width: size, height: size, fontSize: size * 0.38, background: bg, color: textOn(bg) }}>
      {initials}
    </span>
  )
}

export function confirmDelete(what) {
  return window.confirm(`¿Seguro que quieres borrar ${what}? No se puede deshacer.`)
}

// "3 personas", "1 persona"
export function plural(n, one, many) {
  return `${n} ${n === 1 ? one : many}`
}

// Tira de días de la semana (número grande + día abreviado), como un selector de fecha.
// marks: { 'YYYY-MM-DD': true } pinta un punto en los días con sesiones.
export function DateStrip({ days, selected, today, marks = {}, onPick, className = '' }) {
  return (
    <div className={`date-strip ${className}`} role="tablist">
      {days.map((d) => (
        <button
          key={d}
          role="tab"
          aria-selected={d === selected}
          className={`ds-day ${d === selected ? 'is-selected' : ''} ${d === today ? 'is-today' : ''}`}
          onClick={() => onPick(d)}
        >
          <span className="ds-num">{fromISO(d).getDate()}</span>
          <span className="ds-wd">{weekdayShort(d)}</span>
          <span className={`ds-dot ${marks[d] ? '' : 'is-empty'}`} />
        </button>
      ))}
    </div>
  )
}

// Control de anterior / actual / siguiente con flechas
export function Stepper({ onPrev, onNext, onToday, todayLabel, prevLabel, nextLabel }) {
  return (
    <div className="segmented stepper">
      <button onClick={onPrev} aria-label={prevLabel} title={prevLabel}><IconChevronLeft size={18} /></button>
      <button onClick={onToday}>{todayLabel}</button>
      <button onClick={onNext} aria-label={nextLabel} title={nextLabel}><IconChevronRight size={18} /></button>
    </div>
  )
}

// Botones de editar y borrar de una fila de lista. No abren la ficha al pulsarlos.
export function RowActions({ onEdit, onDelete, name }) {
  const stop = (fn) => (e) => {
    e.stopPropagation()
    fn()
  }
  return (
    <div className="row-btns">
      <button className="icon-btn" onClick={stop(onEdit)} aria-label={`Editar ${name}`} title="Editar">
        <IconEdit size={19} />
      </button>
      {onDelete && (
        <button className="icon-btn icon-btn-danger" onClick={stop(onDelete)} aria-label={`Borrar ${name}`} title="Borrar">
          <IconTrash size={19} />
        </button>
      )}
    </div>
  )
}
