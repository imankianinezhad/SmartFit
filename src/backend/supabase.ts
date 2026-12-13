import type { SupabaseClient } from '@supabase/supabase-js'
import type { UserData } from '@/types'
import { AuthError, COLLECTIONS, type Backend, type CollectionKey, type SharePayload } from './types'
import { emptyData, migrate } from './defaults'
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
  const sb: SupabaseClient = createClient(url, anonKey, { auth: { persistSession: true, autoRefreshToken: true } })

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
      await sb.auth.signOut()
    },
    async loadData(userId) {
      const out = emptyData()
      const { data: prof } = await sb.from('profiles').select('*').eq('user_id', userId).maybeSingle()
      if (prof) {
        out.profile = prof.profile ?? null
        out.settings = { ...out.settings, ...(prof.settings ?? {}) }
        out.favorites = prof.favorites ?? []
        out.activePlanId = prof.active_plan_id ?? null
      }
      await Promise.all(
        COLLECTIONS.map(async (key) => {
          const { data, error } = await sb.from(TABLES[key]).select('data').eq('user_id', userId)
          if (error) throw error
          ;(out[key] as unknown[]) = (data ?? []).map((r: { data: unknown }) => r.data)
        }),
      )
      return migrate(out)
    },
    async saveData(userId, data: UserData, changed) {
      const profileKeys: (keyof UserData)[] = ['profile', 'settings', 'favorites', 'activePlanId']
      if (changed.some((k) => profileKeys.includes(k))) {
        const { error } = await sb.from('profiles').upsert({
          user_id: userId,
          profile: data.profile,
          settings: data.settings,
          favorites: data.favorites,
          active_plan_id: data.activePlanId,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'user_id' })
        if (error) throw error
      }
      for (const key of COLLECTIONS) {
        if (!changed.includes(key)) continue
        const items = data[key] as { id: string; date?: string; startDate?: string }[]
        const rows = items.map((it) => ({ id: it.id, user_id: userId, date: it.date ?? it.startDate ?? null, data: it, updated_at: new Date().toISOString() }))
        if (rows.length) {
          const { error } = await sb.from(TABLES[key]).upsert(rows, { onConflict: 'user_id,id' })
          if (error) throw error
        }
        // Delete rows that were removed locally.
        const { data: existing } = await sb.from(TABLES[key]).select('id').eq('user_id', userId)
        const keep = new Set(items.map((i) => i.id))
        const gone = (existing ?? []).map((r: { id: string }) => r.id).filter((id) => !keep.has(id))
        if (gone.length) await sb.from(TABLES[key]).delete().in('id', gone).eq('user_id', userId)
      }
    },
    async deleteAllData(userId) {
      for (const key of COLLECTIONS) await sb.from(TABLES[key]).delete().eq('user_id', userId)
      await sb.from('shared_links').delete().eq('user_id', userId)
      await sb.from('profiles').delete().eq('user_id', userId)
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
