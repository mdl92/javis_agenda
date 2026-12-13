// Borrados con todo lo que depende de cada elemento.
// Cada función pide confirmación y devuelve true si se ha borrado.
import { COL, update, remove, removeWhere } from './db'
import { confirmDelete } from '../components/ui'
import { revokeAccess } from './accounts'

// Jugador o cliente: lo quita de sus grupos, borra su historial y le quita el acceso a la app
export async function deleteClient(client, groups) {
  if (!confirmDelete(`a ${client.name}, su historial y sus lesiones`)) return false
  const mine = groups.filter((g) => (g.memberIds || []).includes(client.id))
  for (const g of mine) await update(COL.groups, g.id, { memberIds: g.memberIds.filter((m) => m !== client.id) })
  await removeWhere(COL.logs, [['clientId', '==', client.id]])
  await revokeAccess(client, { keepClient: true }).catch(() => {})
  await remove(COL.clients, client.id)
  return true
}

// Grupo: borra también todas sus sesiones
export async function deleteGroup(group) {
  if (!confirmDelete(`el grupo «${group.name}» y todas sus sesiones`)) return false
  await removeWhere(COL.sessions, [['groupId', '==', group.id]])
  await remove(COL.groups, group.id)
  return true
}

// Ejercicio: las sesiones que lo usaban lo mostrarán como «Ejercicio borrado»
export async function deleteExercise(exercise) {
  if (!confirmDelete(`«${exercise.name}»`)) return false
  await remove(COL.exercises, exercise.id)
  return true
}
