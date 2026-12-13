// Datos de ejemplo para el modo demo (solo se usan sin Firebase).
import { addDays, startOfWeek, todayISO } from '../utils/dates'

export function buildSeed() {
  const monday = startOfWeek(todayISO())
  const d = (i) => addDays(monday, i)

  const exercises = {
    ex1: { name: 'Sentadilla goblet', category: 'Fuerza', material: 'Kettlebell', description: 'Pies a la anchura de hombros, pecho alto.', defaultSets: 3, defaultReps: '10' },
    ex2: { name: 'Peso muerto rumano', category: 'Fuerza', material: 'Barra / mancuernas', description: 'Bisagra de cadera, espalda neutra.', defaultSets: 3, defaultReps: '8' },
    ex3: { name: 'Zancada lateral', category: 'Fuerza', material: '', description: '', defaultSets: 3, defaultReps: '8 por lado' },
    ex4: { name: 'Lanzamiento balón medicinal rotacional', category: 'Potencia', material: 'Balón medicinal 3 kg', description: 'Contra pared, simulando drive y revés.', defaultSets: 4, defaultReps: '6 por lado' },
    ex5: { name: 'Saltos al cajón', category: 'Potencia', material: 'Cajón', description: 'Aterrizar con las rodillas alineadas y amortiguando.', defaultSets: 4, defaultReps: '5' },
    ex6: { name: 'Desplazamientos en abanico', category: 'Agilidad', material: 'Conos', description: '5 conos en abanico desde el centro.', defaultSets: 5, defaultReps: '20 s' },
    ex7: { name: 'Escalera de coordinación', category: 'Agilidad', material: 'Escalera', description: '', defaultSets: 4, defaultReps: '2 pasadas' },
    ex8: { name: 'Plancha frontal', category: 'Core', material: '', description: '', defaultSets: 3, defaultReps: '30 s' },
    ex9: { name: 'Pallof press', category: 'Core', material: 'Banda elástica', description: 'Anti-rotación.', defaultSets: 3, defaultReps: '10 por lado' },
    ex10: { name: 'Rotación externa con banda', category: 'Prevención', material: 'Banda elástica', description: 'Prevención de hombro.', defaultSets: 3, defaultReps: '15' },
    ex11: { name: 'Movilidad de cadera 90/90', category: 'Movilidad', material: '', description: '', defaultSets: 2, defaultReps: '8 por lado' },
    ex12: { name: 'Sprints 10 m', category: 'Velocidad', material: 'Conos', description: 'Salida reactiva a señal.', defaultSets: 6, defaultReps: '1' },
  }

  const clients = {
    c1: { kind: 'jugador', name: 'Lucía Martínez', phone: '600 111 222', email: '', birthDate: '2008-04-12', level: 'Competición', notes: 'Torneos regionales sub-18.', active: true, injuries: [] },
    c2: { kind: 'jugador', name: 'Pablo Sánchez', phone: '600 333 444', email: '', birthDate: '2007-09-02', level: 'Competición', notes: '', active: true,
      injuries: [{ id: 'i1', zone: 'Hombro derecho', description: 'Tendinopatía del supraespinoso', startDate: d(-10), endDate: '', status: 'activa', restrictions: 'Nada por encima de la cabeza. Sin lanzamientos con carga.' }] },
    c3: { kind: 'jugador', name: 'Marta Ruiz', phone: '', email: '', birthDate: '2009-01-20', level: 'Competición', notes: '', active: true, injuries: [] },
    c4: { kind: 'cliente', name: 'Javier López', phone: '', email: '', birthDate: '1985-06-30', level: 'Adulto', notes: 'Viene a mejorar condición física general.', active: true,
      injuries: [{ id: 'i2', zone: 'Tobillo izquierdo', description: 'Esguince grado I', startDate: d(-30), endDate: '', status: 'en recuperación', restrictions: 'Evitar saltos y cambios de dirección bruscos.' }] },
    c5: { kind: 'cliente', name: 'Ana Pérez', phone: '', email: '', birthDate: '1990-11-05', level: 'Adulto', notes: '', active: true, injuries: [] },
    c6: { kind: 'jugador', name: 'Hugo García', phone: '', email: '', birthDate: '2011-03-15', level: 'Infantil', notes: '', active: true, injuries: [] },
  }

  const groups = {
    g1: { name: 'Competición sub-18', color: '#8D214C', description: 'Grupo de jugadores de torneo.', memberIds: ['c1', 'c2', 'c3'] },
    g2: { name: 'Adultos mañana', color: '#DF824D', description: 'Condición física general.', memberIds: ['c4', 'c5'] },
    g3: { name: 'Hugo (individual)', color: '#8FAE6B', description: 'Sesiones individuales.', memberIds: ['c6'] },
  }

  const row = (exerciseId, sets, reps, extra = {}) => ({ exerciseId, sets, reps, load: '', rest: '', notes: '', ...extra })

  const sessions = {
    s1: { date: d(0), start: '17:00', end: '18:30', groupId: 'g1', focus: 'Fuerza + core', notes: '',
      exercises: [row('ex11', 2, '8 por lado'), row('ex1', 4, '8', { load: '16 kg' }), row('ex2', 3, '8'), row('ex9', 3, '10 por lado'), row('ex10', 3, '15')] },
    s2: { date: d(1), start: '09:30', end: '10:30', groupId: 'g2', focus: 'Circuito general', notes: '',
      exercises: [row('ex1', 3, '12'), row('ex3', 3, '8 por lado'), row('ex8', 3, '30 s')] },
    s3: { date: d(2), start: '17:00', end: '18:30', groupId: 'g1', focus: 'Potencia y agilidad', notes: 'Pablo: sin lanzamientos.',
      exercises: [row('ex7', 4, '2 pasadas'), row('ex5', 4, '5'), row('ex4', 4, '6 por lado'), row('ex6', 5, '20 s')] },
    s4: { date: d(3), start: '18:30', end: '19:30', groupId: 'g3', focus: 'Velocidad', notes: '',
      exercises: [row('ex12', 6, '1'), row('ex6', 4, '20 s'), row('ex8', 3, '20 s')] },
    s5: { date: d(4), start: '17:00', end: '18:00', groupId: 'g1', focus: 'Velocidad + prevención', notes: '',
      exercises: [row('ex12', 8, '1'), row('ex10', 3, '15'), row('ex11', 2, '8 por lado')] },
  }

  // Cuestionarios de hoy para ver cómo funciona la revisión del entrenador
  const today = todayISO()
  const at = (h, m) => new Date(`${today}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`).getTime()
  const wellness = {
    [`c1_${today}`]: { clientId: 'c1', date: today, tennis: true, sleepHours: 8, sleepQuality: 4, fatigue: 2, soreness: 2, stress: 2, mood: 4, comment: '', createdAt: at(7, 45) },
    [`c2_${today}`]: { clientId: 'c2', date: today, tennis: true, sleepHours: 5.5, sleepQuality: 2, fatigue: 4, soreness: 3, stress: 3, mood: 3, comment: 'Me he despertado varias veces, noto el hombro cargado.', createdAt: at(8, 10) },
    [`c4_${today}`]: { clientId: 'c4', date: today, tennis: false, sleepHours: 7, sleepQuality: 3, fatigue: 3, soreness: 2, stress: 3, mood: 4, comment: '', createdAt: at(7, 20) },
  }
  const afterTraining = {
    [`c1_${today}_tenis`]: { clientId: 'c1', date: today, type: 'tenis', rpe: 7, minutes: 90, feeling: 4, pain: false, painZone: '', comment: 'Mucho mejor con el revés cortado.', createdAt: at(12, 5) },
  }

  return { exercises, clients, groups, sessions, trainingLogs: {}, wellness, afterTraining, dayPlans: {}, users: {} }
}
