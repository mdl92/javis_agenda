import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { subscribe, COL } from './db'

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

const EMPTY = []
const byName = (a, b) => (a.name || '').localeCompare(b.name || '', 'es')

// Ejercicios, clientes y grupos se cargan una sola vez para toda la app.
const MasterCtx = createContext(null)

export function MasterDataProvider({ children }) {
  const exercises = useCollection(COL.exercises)
  const clients = useCollection(COL.clients)
  const groups = useCollection(COL.groups)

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
