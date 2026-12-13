import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { AuthUser, Profile, UserData } from '@/types'
import { initBackend, type Backend } from '@/backend'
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
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, name: string) => Promise<void>
  signOut: () => Promise<void>
  /** Apply an immutable update; `keys` lists which parts of UserData changed (for efficient sync). */
  update: (keys: (keyof UserData)[], fn: (d: UserData) => UserData) => void
  replaceAll: (d: UserData) => void
}

const StoreCtx = createContext<Store | null>(null)

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [backend, setBackend] = useState<Backend | null>(null)
  const [user, setUser] = useState<AuthUser | null>(null)
  const [data, setData] = useState<UserData>(emptyData)
  const [ready, setReady] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const pending = useRef<Set<keyof UserData>>(new Set())
  const timer = useRef<number | undefined>(undefined)
  const latest = useRef<UserData>(data)
  latest.current = data

  useEffect(() => {
    ;(async () => {
      const b = await initBackend()
      setBackend(b)
      try {
        const u = await b.getSession()
        if (u) {
          const d = await b.loadData(u.id)
          registerCustomFoods(d.customFoods)
          setUser(u)
          setData(d)
        }
      } catch (e) {
        console.error(e)
      }
      setReady(true)
    })()
  }, [])

  const flush = useCallback(async () => {
    if (!backend || !user) return
    const keys = [...pending.current]
    pending.current.clear()
    if (!keys.length) return
    setSaving(true)
    try {
      await backend.saveData(user.id, latest.current, keys)
      setSaveError(null)
    } catch (e) {
      console.error(e)
      keys.forEach((k) => pending.current.add(k))
      setSaveError(e instanceof Error ? e.message : String(e))
    } finally {
      setSaving(false)
    }
  }, [backend, user])

  const update = useCallback<Store['update']>((keys, fn) => {
    setData((prev) => {
      const next = fn(prev)
      if (keys.includes('customFoods')) registerCustomFoods(next.customFoods)
      latest.current = next
      return next
    })
    keys.forEach((k) => pending.current.add(k))
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(flush, 400)
  }, [flush])

  useEffect(() => {
    const h = () => { if (pending.current.size) void flush() }
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [flush])

  const load = useCallback(async (b: Backend, u: AuthUser) => {
    const d = await b.loadData(u.id)
    registerCustomFoods(d.customFoods)
    setData(d)
    setUser(u)
  }, [])

  const value = useMemo<Store>(() => ({
    ready, backend, user, data, saving, saveError,
    signIn: async (email, password) => { if (!backend) return; await load(backend, await backend.signIn(email, password)) },
    signUp: async (email, password, name) => { if (!backend) return; await load(backend, await backend.signUp(email, password, name)) },
    signOut: async () => { await flush(); await backend?.signOut(); setUser(null); setData(emptyData()) },
    update,
    replaceAll: (d) => {
      registerCustomFoods(d.customFoods)
      setData(d)
      ;(Object.keys(d) as (keyof UserData)[]).forEach((k) => pending.current.add(k))
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(flush, 100)
    },
  }), [ready, backend, user, data, saving, saveError, update, flush, load])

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
