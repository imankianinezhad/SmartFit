import { useCallback } from 'react'
import { useStore } from '@/store/AppStore'
import type { UiMode } from '@/types'

/** Simple vs full interface. Stored with the user's settings so it follows them across devices. */
export function useUiMode(): [UiMode, (m: UiMode) => void] {
  const { data, update } = useStore()
  const mode: UiMode = data.settings.uiMode ?? 'simple'
  const setMode = useCallback((m: UiMode) => update(['settings'], (d) => ({ ...d, settings: { ...d.settings, uiMode: m } })), [update])
  return [mode, setMode]
}
