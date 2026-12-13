// Nombre que aparece en la barra lateral. Cámbialo por el del entrenador o centro.
export const APP_NAME = 'Planner Físico'

export const EXERCISE_CATEGORIES = [
  'Calentamiento',
  'Fuerza',
  'Potencia',
  'Velocidad',
  'Agilidad',
  'Resistencia',
  'Core',
  'Movilidad',
  'Prevención',
  'Vuelta a la calma',
  'Otro',
]

// Colores de grupo a partir de la paleta (ciruela, frambuesa, naranja, mostaza, verde)
export const GROUP_COLORS = ['#8D214C', '#DF824D', '#E2B95B', '#442532', '#C2627F', '#8FAE6B', '#B4573A', '#7A5C8E']

export const INJURY_STATUS = [
  { value: 'activa', label: 'Activa', className: 'status-activa' },
  { value: 'en recuperación', label: 'En recuperación', className: 'status-en-recuperacion' },
  { value: 'recuperada', label: 'Recuperada', className: 'status-recuperada' },
]

// Tipos de cuenta. El rol se guarda en users/{UID}.role
export const ROLES = {
  preparador: 'Preparador físico',
  entrenador: 'Entrenador de tenis',
  jugador: 'Jugador',
}

// Cuenta principal del preparador físico. Siempre tiene acceso completo,
// aunque su ficha en users/ no tenga rol (también está fija en firestore.rules).
export const ADMIN_UID = 'cWlrWnzQBFbsXLm8NuuOFozks202'

// Tipos de ficha: los jugadores entrenan tenis y físico; los clientes, solo físico.
// Las fichas antiguas sin «kind» se tratan como jugador.
export const CLIENT_KINDS = {
  jugador: 'Jugador de tenis',
  cliente: 'Solo físico',
}
export const kindOf = (client) => client?.kind || 'jugador'

// Cuestionario de descanso de cada mañana. Escalas del 1 al 5.
// «good» indica qué extremo es el bueno, para avisar de los valores preocupantes.
export const WELLNESS_QUESTIONS = [
  { key: 'sleepQuality', label: 'Calidad del sueño', low: 'Muy mala', high: 'Muy buena', good: 'high' },
  { key: 'fatigue', label: 'Fatiga', low: 'Nada', high: 'Mucha', good: 'low' },
  { key: 'soreness', label: 'Dolor muscular', low: 'Nada', high: 'Mucho', good: 'low' },
  { key: 'stress', label: 'Estrés', low: 'Nada', high: 'Mucho', good: 'low' },
  { key: 'mood', label: 'Ánimo', low: 'Muy bajo', high: 'Muy bueno', good: 'high' },
]

// Un valor es preocupante si está en los dos puntos del extremo malo
export const isWorrying = (q, value) => (q.good === 'high' ? value <= 2 : value >= 4)

// Esfuerzo percibido (escala de Borg CR-10)
export const RPE_LABELS = {
  0: 'Reposo',
  1: 'Muy, muy suave',
  2: 'Muy suave',
  3: 'Moderado',
  4: 'Algo duro',
  5: 'Duro',
  6: 'Duro',
  7: 'Muy duro',
  8: 'Muy duro',
  9: 'Muy, muy duro',
  10: 'Máximo',
}

export const FEELING = { key: 'feeling', label: 'Cómo te sientes', low: 'Muy mal', high: 'Muy bien', good: 'high' }

// Tipos de entrenamiento con cuestionario posterior y quién lo revisa
// Quién revisa los cuestionarios desde la app
export const ACTIVE_REVIEWERS = ['entrenador', 'preparador']
export const REVIEWER_LABELS = { entrenador: 'tu entrenador de tenis', preparador: 'tu preparador físico' }

export const TRAINING_TYPES = {
  tenis: { label: 'Tenis', reviewer: 'entrenador', reviewerLabel: 'tu entrenador de tenis' },
  fisico: { label: 'Físico', reviewer: 'preparador', reviewerLabel: 'tu preparador físico' },
}
