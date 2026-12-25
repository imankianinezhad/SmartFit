import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Bi, Lang } from '@/types'
import { en, type TKey } from './en'
import { fa } from './fa'
import { SUITE } from '@/lib/suite'

const DICTS: Record<Lang, Record<TKey, string>> = { en, fa }
const PREFS = 'smartfit:prefs'

export function readPrefs(): { lang?: Lang; theme?: 'light' | 'dark' | 'system' } {
  try {
    const p = JSON.parse(localStorage.getItem(PREFS) || '{}')
    const shared = localStorage.getItem('wl')
    if (SUITE && (shared === 'en' || shared === 'fa')) p.lang = shared
    return p
  } catch { return {} }
}
export function writePrefs(p: Partial<ReturnType<typeof readPrefs>>) {
  localStorage.setItem(PREFS, JSON.stringify({ ...readPrefs(), ...p }))
  if (SUITE && p.lang) localStorage.setItem('wl', p.lang)
}

export type TFn = (key: TKey, vars?: Record<string, string | number>) => string

interface Ctx {
  lang: Lang
  dir: 'ltr' | 'rtl'
  setLang: (l: Lang) => void
  t: TFn
  tr: (b: Bi | undefined) => string
  num: (n: number, digits?: number) => string
  date: (iso: string, opts?: Intl.DateTimeFormatOptions) => string
}

const I18nCtx = createContext<Ctx | null>(null)

export function translate(lang: Lang, key: TKey, vars?: Record<string, string | number>): string {
  let s = DICTS[lang][key] ?? DICTS.en[key] ?? key
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v))
  return s
}

export function formatNumber(lang: Lang, n: number, digits = 0) {
  return new Intl.NumberFormat(lang === 'fa' ? 'fa-IR' : 'en-CA', { maximumFractionDigits: digits, minimumFractionDigits: 0 }).format(Number.isFinite(n) ? n : 0)
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => readPrefs().lang ?? 'en')
  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr'
    document.title = lang === 'fa' ? 'اسمارت‌فیت – برنامه‌ریز تغذیه و تناسب اندام' : 'SmartFit Nutrition – Personal Diet & Fitness Planner'
  }, [lang])
  const setLang = useCallback((l: Lang) => { writePrefs({ lang: l }); setLangState(l) }, [])
  const value = useMemo<Ctx>(() => ({
    lang,
    dir: lang === 'fa' ? 'rtl' : 'ltr',
    setLang,
    t: (key, vars) => translate(lang, key, vars),
    tr: (b) => (b ? b[lang] || b.en : ''),
    num: (n, digits = 0) => formatNumber(lang, n, digits),
    date: (iso, opts) => {
      const d = new Date(iso.length <= 10 ? iso + 'T12:00:00' : iso)
      return new Intl.DateTimeFormat(lang === 'fa' ? (SUITE ? 'fa-IR-u-ca-gregory' : 'fa-IR') : 'en-CA', opts ?? { year: 'numeric', month: 'short', day: 'numeric' }).format(d)
    },
  }), [lang, setLang])
  return <I18nCtx.Provider value={value}>{children}</I18nCtx.Provider>
}

export function useI18n() {
  const c = useContext(I18nCtx)
  if (!c) throw new Error('useI18n outside provider')
  return c
}
