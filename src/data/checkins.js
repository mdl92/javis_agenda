// Cuestionarios del jugador y plan del día.
//
// wellness/{clientId}_{fecha}          descanso de la mañana. seenBy.entrenador / seenBy.preparador
// afterTraining/{clientId}_{fecha}_{tipo}  después de entrenar (tipo: tenis o fisico). seen
// dayPlans/{id}                        plan del día: objetivos, contenido y destinatarios
import { COL, set, update, create, remove } from './db'
import { kindOf } from '../constants'

export const wellnessId = (clientId, date) => `${clientId}_${date}`
export const afterId = (clientId, date, type) => `${clientId}_${date}_${type}`

// «tennis» marca las respuestas de jugadores de tenis: son las que ve el entrenador
export function saveWellness(client, date, answers) {
  return set(COL.wellness, wellnessId(client.id, date), {
    ...answers,
    clientId: client.id,
    date,
    tennis: kindOf(client) === 'jugador',
  })
}

export function saveAfterTraining(client, date, type, answers) {
  return set(COL.afterTraining, afterId(client.id, date, type), { ...answers, clientId: client.id, date, type })
}

const stamp = (user) => ({ by: user.uid, name: user.name || '', at: Date.now() })

// Pulgar arriba del entrenador o del preparador: el jugador ve que lo han leído.
// Llamarlo con seen = false lo desmarca.
export function markWellnessSeen(entry, user, seen = true) {
  return update(COL.wellness, entry.id, { seenBy: { ...entry.seenBy, [user.role]: seen ? stamp(user) : null } })
}

export function markAfterSeen(entry, user, seen = true) {
  return update(COL.afterTraining, entry.id, { seen: seen ? stamp(user) : null })
}

export function sendPlan(plan, user) {
  return create(COL.plans, { ...plan, authorId: user.uid, authorName: user.name || '', authorRole: user.role })
}

export const updatePlan = (id, plan) => update(COL.plans, id, plan)
export const deletePlan = (id) => remove(COL.plans, id)
