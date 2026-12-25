import type { SupabaseClient } from '@supabase/supabase-js'
import type { RowChanges, UserData } from '@/types'
import { AuthError, COLLECTIONS, type Backend, type CollectionKey, type SharePayload } from './types'
import { emptyData, migrate, setKnownWeight } from './defaults'
import { gymToWorkout, isGym, type GymSession } from './gym'
import { SESSION_KEY, SUITE } from '@/lib/suite'
import { randomHex } from './crypto'

/**
 * Supabase backend. Each collection lives in its own table with Row Level Security so that a user
 * can only read and write rows where user_id = auth.uid(). See supabase/migrations/0001_init.sql.
 */

export const TABLES: Record<CollectionKey, string> = {
  foodLog: 'food_log_entries',
  water: 'water_logs',
  plans: 'meal_plans',
  supplements: 'supplement_schedules',
  supplementLogs: 'supplement_logs',
  workouts: 'workouts',
  progress: 'progress_entries',
  customFoods: 'custom_foods',
}

function mapAuthError(e: { message?: string; status?: number } | null): AuthError {
  const m = (e?.message ?? '').toLowerCase()
  if (m.includes('invalid login')) return new AuthError('invalid_credentials')
  if (m.includes('already registered') || m.includes('already been registered')) return new AuthError('email_taken')
  if (m.includes('password')) return new AuthError('weak_password', e?.message)
  if (m.includes('email')) return new AuthError('invalid_email', e?.message)
  if (m.includes('fetch')) return new AuthError('network')
  return new AuthError('unknown', e?.message)
}

export async function createSupabaseBackend(url: string, anonKey: string): Promise<Backend> {
  const { createClient } = await import('@supabase/supabase-js')
  const sb: SupabaseClient = createClient(url, anonKey, { auth: { persistSession: true, autoRefreshToken: true, ...(SUITE ? { storageKey: SESSION_KEY } : {}) } })

  /** Supabase returns at most 1000 rows per request; read every page. */
  const readAll = async <T,>(table: string, columns: string, userId: string, order: string[]): Promise<T[]> => {
    const out: T[] = []
    for (let from = 0; ; from += 1000) {
      let q = sb.from(table).select(columns).eq('user_id', userId)
      for (const o of order) q = q.order(o)
      const { data, error } = await q.range(from, from + 999)
      if (error) throw error
      out.push(...((data ?? []) as T[]))
      if ((data ?? []).length < 1000) return out
    }
  }

  const toUser = (u: { id: string; email?: string; user_metadata?: Record<string, unknown> }) => ({
    id: u.id,
    email: u.email ?? '',
    name: String(u.user_metadata?.name ?? ''),
  })

  return {
    mode: 'supabase',
    async getSession() {
      const { data } = await sb.auth.getSession()
      return data.session?.user ? toUser(data.session.user) : null
    },
    async signUp(email, password, name) {
      const { data, error } = await sb.auth.signUp({ email, password, options: { data: { name } } })
      if (error) throw mapAuthError(error)
      if (!data.user) throw new AuthError('unknown')
      if (!data.session) throw new AuthError('unknown', 'confirm_email')
      return toUser(data.user)
    },
    async signIn(email, password) {
      const { data, error } = await sb.auth.signInWithPassword({ email, password })
      if (error || !data.user) throw mapAuthError(error)
      return toUser(data.user)
    },
    async signOut() {
      await sb.auth.signOut({ scope: 'local' })
      if (SUITE) localStorage.removeItem('wcu') // the workout app's "signed in as" marker
    },
    async loadData(userId) {
      const out = emptyData()
      const { data: prof, error: profError } = await sb.from('profiles').select('*').eq('user_id', userId).maybeSingle()
      // Never continue with an empty profile after a failed read: saving it would erase the real one.
      if (profError) throw profError
      if (SUITE) setKnownWeight(prof?.weight_kg ? Number(prof.weight_kg) : null)
      if (prof) {
        out.profile = prof.profile ?? null
        out.settings = { ...out.settings, ...(prof.settings ?? {}) }
        out.favorites = prof.favorites ?? []
        out.activePlanId = prof.active_plan_id ?? null
      }
      await Promise.all(
        COLLECTIONS.map(async (key) => {
          const rows = await readAll<{ data: unknown }>(TABLES[key], 'data', userId, ['id'])
          ;(out[key] as unknown[]) = rows.map((r) => r.data)
        }),
      )
      if (SUITE) {
        // Weight is shared with the workout app; whichever app changed it last wins.
        const kg = Number(prof?.weight_kg)
        if (out.profile && kg >= 30 && kg <= 300) out.profile = { ...out.profile, weightKg: kg }
        try {
          const time = out.profile?.workoutTime || '18:00'
          const gym = await readAll<GymSession>('sessions', 'date,day,data', userId, ['date', 'day'])
          out.workouts = [...out.workouts.filter((w) => !isGym(w.id)), ...gym.map((g) => gymToWorkout(g, time)).filter((w) => w !== null)]
        } catch (e) {
          console.warn('[SmartFit] workout sessions unavailable', e)
        }
      }
      return migrate(out)
    },
    async saveData(userId, data: UserData, changed, touched?: RowChanges) {
      const profileKeys: (keyof UserData)[] = ['profile', 'settings', 'favorites', 'activePlanId']
      if (changed.some((k) => profileKeys.includes(k))) {
        const { error } = await sb.from('profiles').upsert({
          user_id: userId,
          profile: data.profile,
          settings: data.settings,
          favorites: data.favorites,
          active_plan_id: data.activePlanId,
          ...(SUITE && data.profile && changed.includes('profile') ? { weight_kg: data.profile.weightKg } : {}),
          updated_at: new Date().toISOString(),
        }, { onConflict: 'user_id' })
        if (error) throw error
      }
      for (const key of COLLECTIONS) {
        if (!changed.includes(key)) continue
        const up = touched?.[key]?.upsert
        const items = (data[key] as { id: string; date?: string; startDate?: string }[]).filter((it) => !isGym(it.id) && (!up || up.has(it.id)))
        const rows = items.map((it) => ({ id: it.id, user_id: userId, date: it.date ?? it.startDate ?? null, data: it, updated_at: new Date().toISOString() }))
        for (let i = 0; i < rows.length; i += 200) {
          const { error } = await sb.from(TABLES[key]).upsert(rows.slice(i, i + 200), { onConflict: 'user_id,id' })
          if (error) throw error
        }
        // Only delete what was removed here; rows added on another device stay.
        const gone = [...(touched?.[key]?.remove ?? [])].filter((id) => !isGym(id))
        for (let i = 0; i < gone.length; i += 100) {
          const { error } = await sb.from(TABLES[key]).delete().in('id', gone.slice(i, i + 100)).eq('user_id', userId)
          if (error) throw error
        }
      }
    },
    async deleteAllData(userId) {
      const must = async (q: PromiseLike<{ error: unknown }>) => { const { error } = await q; if (error) throw error }
      for (const key of COLLECTIONS) await must(sb.from(TABLES[key]).delete().eq('user_id', userId))
      await must(sb.from('shared_links').delete().eq('user_id', userId))
      if (SUITE) {
        // The row also holds the workout app's body weight, so clear only the nutrition part.
        await must(sb.from('profiles').update({ profile: null, settings: {}, favorites: [], active_plan_id: null }).eq('user_id', userId))
        return
      }
      await must(sb.from('profiles').delete().eq('user_id', userId))
      await sb.auth.signOut()
    },
    async createShare(userId, payload: SharePayload, days) {
      const token = randomHex(24)
      const expires = new Date(Date.now() + days * 86400000).toISOString()
      const { error } = await sb.from('shared_links').insert({ token, user_id: userId, kind: payload.kind, payload, expires_at: expires })
      if (error) throw error
      return `${location.origin}${location.pathname}#/shared?t=${token}`
    },
    async readShare(token) {
      const { data, error } = await sb.rpc('get_shared_link', { p_token: token })
      if (error || !data) return null
      return data as SharePayload
    },
    async revokeShares(userId) {
      await sb.from('shared_links').delete().eq('user_id', userId)
    },
  }
}
