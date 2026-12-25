import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { AuthUser, Profile, RowChanges, UserData } from '@/types'
import { initBackend, type Backend } from '@/backend'
import { COLLECTIONS, type CollectionKey } from '@/backend/types'
import { emptyData } from '@/backend/defaults'
import { registerCustomFoods } from '@/engine/foods'
import { computeTargets, type Targets } from '@/engine/nutrition'

interface Store {
  ready: boolean
  backend: Backend | null
  user: AuthUser | null
  data: UserData
  saving: boolean
  saveError: string | null
  /** Set when a signed-in user's data could not be read. */
  loadError: unknown
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, name: string) => Promise<void>
  signOut: () => Promise<void>
  /** Apply an immutable update; `keys` lists which parts of UserData changed (for efficient sync). */
  update: (keys: (keyof UserData)[], fn: (d: UserData) => UserData) => void
  replaceAll: (d: UserData) => void
}

type Row = { id: string }
/** Add the rows that differ between two versions of the data to `into`. */
function trackRows(into: RowChanges, prev: UserData, next: UserData, keys: (keyof UserData)[]) {
  for (const k of keys) {
    if (!COLLECTIONS.includes(k as CollectionKey) || prev[k] === next[k]) continue
    const c = (into[k] ??= { upsert: new Set(), remove: new Set() })
    const before = new Map((prev[k] as Row[]).map((r) => [r.id, r]))
    for (const r of next[k] as Row[]) {
      if (before.get(r.id) !== r) { c.upsert.add(r.id); c.remove.delete(r.id) }
      before.delete(r.id)
    }
    for (const id of before.keys()) { c.remove.add(id); c.upsert.delete(id) }
  }
}

const StoreCtx = createContext<Store | null>(null)

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [backend, setBackend] = useState<Backend | null>(null)
  const [user, setUser] = useState<AuthUser | null>(null)
  const [data, setData] = useState<UserData>(emptyData)
  const [ready, setReady] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<unknown>(null)
  const rows = useRef<RowChanges>({})
  const inFlight = useRef(false)
  const edits = useRef(0)
  const loadedAt = useRef(0)
  const pending = useRef<Set<keyof UserData>>(new Set())
  const timer = useRef<number | undefined>(undefined)
  const latest = useRef<UserData>(data)
  latest.current = data

  useEffect(() => {
    ;(async () => {
      try {
        const b = await initBackend()
        setBackend(b)
        const u = await b.getSession()
        if (u) {
          const d = await b.loadData(u.id)
          registerCustomFoods(d.customFoods)
          setUser(u)
          setData(d)
          loadedAt.current = Date.now()
        }
      } catch (e) {
        console.error(e)
        setLoadError(e)
      }
      setReady(true)
    })()
  }, [])

  const flush = useCallback(async () => {
    if (!backend || !user) return
    const keys = [...pending.current]
    pending.current.clear()
    if (!keys.length) return
    if (inFlight.current) { keys.forEach((k) => pending.current.add(k)); window.clearTimeout(timer.current); timer.current = window.setTimeout(() => void flushRef.current(), 400); return }
    const touched = rows.current
    rows.current = {}
    inFlight.current = true
    setSaving(true)
    try {
      await backend.saveData(user.id, latest.current, keys, touched)
      setSaveError(null)
    } catch (e) {
      console.error(e)
      keys.forEach((k) => pending.current.add(k))
      // Put the unsaved rows back, letting anything edited meanwhile win.
      for (const k of Object.keys(touched) as (keyof UserData)[]) {
        const c = (rows.current[k] ??= { upsert: new Set(), remove: new Set() })
        touched[k]!.upsert.forEach((id) => { if (!c.remove.has(id)) c.upsert.add(id) })
        touched[k]!.remove.forEach((id) => { if (!c.upsert.has(id)) c.remove.add(id) })
      }
      setSaveError(e instanceof Error ? e.message : String(e))
    } finally {
      inFlight.current = false
      setSaving(false)
    }
  }, [backend, user])
  const flushRef = useRef(flush)
  flushRef.current = flush

  const update = useCallback<Store['update']>((keys, fn) => {
    setData((prev) => {
      const next = fn(prev)
      trackRows(rows.current, prev, next, keys)
      if (keys.includes('customFoods')) registerCustomFoods(next.customFoods)
      latest.current = next
      return next
    })
    edits.current++
    keys.forEach((k) => pending.current.add(k))
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(flush, 400)
  }, [flush])

  useEffect(() => {
    const h = () => { if (pending.current.size) void flush() }
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [flush])

  // Cloud mode: retry unsaved changes, and pick up what other devices saved, when the app is reopened.
  useEffect(() => {
    if (backend?.mode !== 'supabase' || !user) return
    const h = async () => {
      if (pending.current.size) return void flushRef.current()
      if (document.hidden || inFlight.current || Date.now() - loadedAt.current < 30_000) return
      const at = edits.current
      loadedAt.current = Date.now()
      try {
        const d = await backend.loadData(user.id)
        if (at !== edits.current || pending.current.size) return
        registerCustomFoods(d.customFoods)
        setData(d)
      } catch (e) { console.warn(e) }
    }
    document.addEventListener('visibilitychange', h)
    window.addEventListener('online', h)
    return () => { document.removeEventListener('visibilitychange', h); window.removeEventListener('online', h) }
  }, [backend, user])

  const load = useCallback(async (b: Backend, u: AuthUser) => {
    const d = await b.loadData(u.id)
    registerCustomFoods(d.customFoods)
    setData(d)
    setUser(u)
  }, [])

  const value = useMemo<Store>(() => ({
    ready, backend, user, data, saving, saveError, loadError,
    signIn: async (email, password) => { if (!backend) return; await load(backend, await backend.signIn(email, password)) },
    signUp: async (email, password, name) => { if (!backend) return; await load(backend, await backend.signUp(email, password, name)) },
    signOut: async () => { await flush(); await backend?.signOut(); setUser(null); setData(emptyData()) },
    update,
    replaceAll: (d) => {
      edits.current++
      trackRows(rows.current, latest.current, d, Object.keys(d) as (keyof UserData)[])
      registerCustomFoods(d.customFoods)
      setData(d)
      ;(Object.keys(d) as (keyof UserData)[]).forEach((k) => pending.current.add(k))
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(flush, 100)
    },
  }), [ready, backend, user, data, saving, saveError, loadError, update, flush, load])

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>
}

export function useStore() {
  const s = useContext(StoreCtx)
  if (!s) throw new Error('useStore outside provider')
  return s
}

export function useProfile(): Profile {
  const { data } = useStore()
  if (!data.profile) throw new Error('Profile missing')
  return data.profile
}

export function useTargets(trainingDay?: boolean): Targets {
  const p = useProfile()
  return useMemo(() => computeTargets(p, trainingDay === undefined ? {} : { trainingDay }), [p, trainingDay])
}
