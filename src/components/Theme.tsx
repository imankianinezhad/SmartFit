import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { readPrefs, writePrefs } from '@/i18n/I18nProvider'

type Theme = 'light' | 'dark' | 'system'
const Ctx = createContext<{ theme: Theme; setTheme: (t: Theme) => void; dark: boolean }>({ theme: 'system', setTheme: () => {}, dark: false })

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => readPrefs().theme ?? 'system')
  const [sysDark, setSysDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const h = () => setSysDark(mq.matches)
    mq.addEventListener('change', h)
    return () => mq.removeEventListener('change', h)
  }, [])
  const dark = theme === 'dark' || (theme === 'system' && sysDark)
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])
  return <Ctx.Provider value={{ theme, dark, setTheme: (t) => { writePrefs({ theme: t }); setThemeState(t) } }}>{children}</Ctx.Provider>
}
export const useTheme = () => useContext(Ctx)
