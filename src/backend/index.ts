import type { Backend } from './types'
import { createLocalBackend } from './local'
import { SUITE } from '@/lib/suite'

export type { Backend } from './types'

/**
 * Selects the data backend:
 *  - Supabase when VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set (and VITE_BACKEND is not "local").
 *  - Otherwise the local, browser-only backend (no account server needed; works offline).
 */
export async function initBackend(): Promise<Backend> {
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
  const forced = import.meta.env.VITE_BACKEND as string | undefined
  if (url && key && forced !== 'local') {
    try {
      const { createSupabaseBackend } = await import('./supabase')
      return await createSupabaseBackend(url, key)
    } catch (e) {
      if (SUITE) throw e // never fall back to a separate, device-only account
      console.error('[SmartFit] Supabase init failed, falling back to local mode', e)
    }
  }
  return createLocalBackend()
}
