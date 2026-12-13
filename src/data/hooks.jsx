import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { subscribe, subscribeDoc, update, COL } from './db'
import { kindOf } from '../constants'

// Suscripción a una colección que se actualiza sola al cambiar los datos (con filtros opcionales).
export function useCollection(name, constraints = []) {
  const key = JSON.stringify(constraints)
  const [state, setState] = useState({ data: [], loading: true, error: null, key: null })

  useEffect(() => {
    const unsub = subscribe(
      name,
      JSON.parse(key),
      (data) => setState({ data, loading: false, error: null, key }),
      (error) => setState((s) => ({ ...s, loading: false, error, key })),
    )
    return unsub
  }, [name, key])

  const stale = state.key !== key
  return useMemo(
    () => ({ data: stale ? EMPTY : state.data, loading: stale || state.loading, error: state.error }),
    [stale, state],
  )
}

// Suscripción a un único documento (null si no existe, undefined mientras carga)
export function useDoc(name, id) {
  const [state, setState] = useState({ key: null, data: undefined, error: null })
  const key = id ? `${name}/${id}` : null
  useEffect(() => {
    if (!id) return
    return subscribeDoc(
      name,
      id,
      (data) => setState({ key, data, error: null }),
      (error) => setState({ key, data: null, error }),
    )
  }, [name, id, key])
  return state.key === key ? state : { data: id ? undefined : null, error: null }
}

const EMPTY = []
const byName = (a, b) => (a.name || '').localeCompare(b.name || '', 'es')

// Ejercicios, clientes y grupos se cargan una sola vez para toda la app.
const MasterCtx = createContext(null)

// El entrenador de tenis solo carga las fichas de jugador (las reglas no le dejan leer las demás)
const CLIENTS_FOR = { entrenador: [['kind', '==', 'jugador']] }

export function MasterDataProvider({ role, children }) {
  const exercises = useCollection(COL.exercises)
  const clients = useCollection(COL.clients, CLIENTS_FOR[role] || [])
  const groups = useCollection(COL.groups)

  // Las fichas creadas antes de existir los tipos pasan a ser de jugador.
  // Solo lo hace el preparador, una vez por sesión y solo en las fichas sin tipo.
  const backfilled = useRef(false)
  useEffect(() => {
    if (role !== 'preparador' || clients.loading || backfilled.current) return
    backfilled.current = true
    clients.data.filter((c) => !c.kind).forEach((c) => update(COL.clients, c.id, { kind: kindOf(c) }).catch(() => {}))
  }, [role, clients])

  const value = useMemo(() => {
    const ex = [...exercises.data].sort(byName)
    const cl = [...clients.data].sort(byName)
    const gr = [...groups.data].sort(byName)
    return {
      loading: exercises.loading || clients.loading || groups.loading,
      error: exercises.error || clients.error || groups.error,
      exercises: ex,
      clients: cl,
      groups: gr,
      exerciseById: Object.fromEntries(ex.map((e) => [e.id, e])),
      clientById: Object.fromEntries(cl.map((c) => [c.id, c])),
      groupById: Object.fromEntries(gr.map((g) => [g.id, g])),
    }
  }, [exercises, clients, groups])

  return <MasterCtx.Provider value={value}>{children}</MasterCtx.Provider>
}

export function useMasterData() {
  return useContext(MasterCtx)
}

export function activeInjuries(client) {
  return (client?.injuries || []).filter((i) => i.status !== 'recuperada')
}
