import { useEffect, useState, type ReactNode } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { LayoutDashboard, NotebookPen, CalendarDays, ChefHat, Apple, Calculator, Pill, FlaskConical, Dumbbell, LineChart, User, Settings, Menu, Heart, CookingPot, LayoutGrid, Sparkle, X, Sun, Moon, Languages, LogOut, Leaf, CloudOff, Cloud } from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'
import type { TKey } from '@/i18n/en'
import { useStore } from '@/store/AppStore'
import { useTheme } from './Theme'
import { Button } from './ui'
import { cn } from '@/lib/utils'
import { useReminders } from '@/hooks/useReminders'
import { useUiMode } from '@/hooks/useUiMode'
import { useToast } from './Toast'
import { SUITE, WORKOUT_URL } from '@/lib/suite'

interface NavItem { to: string; label: TKey; short?: TKey; icon: typeof LayoutDashboard }
const GROUPS: { label: TKey; items: NavItem[] }[] = [
  { label: 'navgroup.daily', items: [
    { to: '/', label: 'nav.dashboard', icon: LayoutDashboard },
    { to: '/cook', label: 'nav.cook', icon: CookingPot },
    { to: '/log', label: 'nav.log', icon: NotebookPen },
    { to: '/planner', label: 'nav.planner', icon: CalendarDays },
    { to: '/recipes', label: 'nav.recipes', icon: ChefHat },
  ] },
  { label: 'navgroup.nutrition', items: [
    { to: '/calculator', label: 'nav.calculator', icon: Calculator },
    { to: '/foods', label: 'nav.foods', icon: Apple },
    { to: '/vitamins', label: 'nav.vitamins', icon: FlaskConical },
  ] },
  { label: 'navgroup.fitness', items: [
    { to: '/workouts', label: 'nav.workouts', icon: Dumbbell },
    { to: '/supplements', label: 'nav.supplements', icon: Pill },
    { to: '/progress', label: 'nav.progress', icon: LineChart },
  ] },
  { label: 'navgroup.account', items: [
    { to: '/profile', label: 'nav.profile', icon: User },
    { to: '/settings', label: 'nav.settings', icon: Settings },
  ] },
]
const MOBILE: NavItem[] = [GROUPS[0].items[0], GROUPS[0].items[2], GROUPS[0].items[3], GROUPS[0].items[4]]
/** The simple version has only four places to go. */
const SIMPLE: NavItem[] = [
  { to: '/', label: 'nav.cook', short: 'nav.cookShort', icon: CookingPot },
  { to: '/recipes', label: 'nav.recipes', icon: ChefHat },
  { to: '/favorites', label: 'nav.favorites', icon: Heart },
  { to: '/settings', label: 'nav.settings', icon: Settings },
]

export function ModeToggle() {
  const { t } = useI18n()
  const [mode, setMode] = useUiMode()
  const toast = useToast()
  const simple = mode === 'simple'
  return (
    <Button variant="outline" size="sm" data-testid="mode-toggle" title={t('mode.sub')} onClick={() => { setMode(simple ? 'full' : 'simple'); toast(t(simple ? 'mode.switchedFull' : 'mode.switchedSimple')) }}>
      {simple ? <LayoutGrid className="h-4 w-4" /> : <Sparkle className="h-4 w-4" />}
      <span className="hidden sm:inline">{t(simple ? 'mode.toFull' : 'mode.toSimple')}</span>
    </Button>
  )
}

export function Logo({ className, compact }: { className?: string; compact?: boolean }) {
  const { t } = useI18n()
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-teal-600 text-white shadow-md shadow-brand-600/30">
        <Leaf className="h-5 w-5" />
      </div>
      <div className={cn('leading-tight', compact && 'hidden sm:block')}>
        <div className="font-bold tracking-tight">{t('app.name')}</div>
        <div className="text-[11px] text-slate-500 dark:text-slate-400">{t('app.short')}</div>
      </div>
    </div>
  )
}

export function LangThemeToggles({ className }: { className?: string }) {
  const { lang, setLang, t } = useI18n()
  const { dark, setTheme } = useTheme()
  return (
    <div className={cn('flex items-center gap-1', className)}>
      <Button variant="ghost" size="sm" onClick={() => setLang(lang === 'en' ? 'fa' : 'en')} aria-label={t('settings.language')} data-testid="lang-toggle">
        <Languages className="h-4 w-4" />
        <span className={lang === 'en' ? 'font-fa' : ''}>{lang === 'en' ? 'فارسی' : 'English'}</span>
      </Button>
      <Button variant="ghost" size="icon" onClick={() => setTheme(dark ? 'light' : 'dark')} aria-label={t('settings.theme')} data-testid="theme-toggle">
        {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </Button>
    </div>
  )
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useI18n()
  const [mode] = useUiMode()
  const groups = mode === 'simple' ? [{ label: null, items: SIMPLE }] : GROUPS
  return (
    <nav className="space-y-5">
      {groups.map((g) => (
        <div key={g.label ?? 'simple'}>
          {g.label && <div className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{t(g.label)}</div>}
          <ul className="space-y-0.5">
            {g.items.map((it) => (
              <li key={it.to}>
                <NavLink
                  to={it.to}
                  end={it.to === '/'}
                  onClick={onNavigate}
                  className={({ isActive }) => cn('flex items-center gap-3 rounded-xl px-3 text-sm font-medium transition', mode === 'simple' ? 'py-3 text-base' : 'py-2', isActive ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white')}
                >
                  <it.icon className="h-[18px] w-[18px]" />
                  {t(it.label)}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  )
}

export function Layout({ children }: { children?: ReactNode }) {
  const { t } = useI18n()
  const { user, signOut, backend, saving, saveError } = useStore()
  const [open, setOpen] = useState(false)
  const [mode] = useUiMode()
  const simple = mode === 'simple'
  const bottom = simple ? SIMPLE : MOBILE
  const loc = useLocation()
  // Let a just-made edit finish saving before leaving the page.
  const toWorkout = () => window.setTimeout(() => location.assign(WORKOUT_URL), 700)
  useReminders()
  useEffect(() => { window.scrollTo(0, 0) }, [loc.pathname])
  return (
    <div className="min-h-screen lg:flex">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-e border-slate-200 bg-white/70 p-4 backdrop-blur lg:flex dark:border-slate-800 dark:bg-slate-900/60">
        <Logo className="mb-6 px-2" />
        <div className="flex-1 overflow-y-auto scrollbar-thin"><NavLinks /></div>
        <div className="mt-4 border-t border-slate-200 pt-3 text-xs text-slate-500 dark:border-slate-800">
          <div className="truncate px-2 font-medium text-slate-700 dark:text-slate-300">{user?.name || user?.email}</div>
          <div className="truncate px-2 ltr-nums">{user?.email}</div>
          <Button variant="ghost" size="sm" className="mt-2 w-full justify-start" onClick={signOut}><LogOut className="h-4 w-4" />{t('auth.signOut')}</Button>
        </div>
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 animate-fade-in bg-slate-900/40" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 start-0 flex w-72 animate-slide-up flex-col bg-white p-4 shadow-xl dark:bg-slate-900">
            <div className="mb-5 flex items-center justify-between"><Logo /><Button variant="ghost" size="icon" onClick={() => setOpen(false)} aria-label={t('common.close')}><X className="h-5 w-5" /></Button></div>
            <div className="flex-1 overflow-y-auto"><NavLinks onNavigate={() => setOpen(false)} /></div>
            <Button variant="ghost" size="sm" className="mt-3 justify-start" onClick={signOut}><LogOut className="h-4 w-4" />{t('auth.signOut')}</Button>
          </div>
        </div>
      )}

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-slate-200 bg-white/80 px-3 backdrop-blur sm:px-6 dark:border-slate-800 dark:bg-slate-950/80">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className={cn('lg:hidden', simple && 'hidden')} onClick={() => setOpen(true)} aria-label={t('common.menu')} data-testid="menu-button"><Menu className="h-5 w-5" /></Button>
            <Logo className="lg:hidden" compact />
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1 text-xs text-slate-500 sm:inline-flex" title={backend?.mode === 'supabase' ? t('settings.backendSupabase') : t('settings.backendLocal')}>
              {backend?.mode === 'supabase' ? <Cloud className="h-3.5 w-3.5" /> : <CloudOff className="h-3.5 w-3.5" />}
              {saveError ? <span className="text-rose-600">{t('common.saveError')}</span> : saving ? t('common.saving') : t('common.saved')}
            </span>
            {SUITE && <Button variant="outline" size="sm" data-testid="to-workout" aria-label={t('nav.gym')} onClick={toWorkout}><Dumbbell className="h-4 w-4" /><span className="max-[430px]:hidden">{t('suite.gymShort')}</span></Button>}
            {user && <ModeToggle />}
            <LangThemeToggles />
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl animate-fade-in px-3 py-5 pb-28 sm:px-6 lg:pb-10">{children ?? <Outlet />}</main>
        <footer className="hidden px-6 pb-6 text-center text-xs text-slate-400 lg:block">
          {t('app.name')} · {t('app.developer')}: <a className="hover:text-brand-600" href="https://imankiani.com" target="_blank" rel="noreferrer">Iman Kiani – imankiani.com</a> · {t('app.notMedical')}
        </footer>
      </div>

      {/* Mobile bottom nav */}
      <nav style={{ gridTemplateColumns: `repeat(${bottom.length + (simple ? 0 : 1)}, minmax(0, 1fr))` }} className="fixed inset-x-0 bottom-0 z-30 grid border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden dark:border-slate-800 dark:bg-slate-950/95">
        {bottom.map((it) => (
          <NavLink key={it.to} to={it.to} end={it.to === '/'} className={({ isActive }) => cn('flex flex-col items-center gap-0.5 py-2 text-[11px]', isActive ? 'text-brand-600 dark:text-brand-400' : 'text-slate-500')}>
            <it.icon className="h-5 w-5" />
            {t(it.short ?? it.label)}
          </NavLink>
        ))}
        {!simple && (
          <button type="button" onClick={() => setOpen(true)} className="flex flex-col items-center gap-0.5 py-2 text-[11px] text-slate-500">
            <Menu className="h-5 w-5" />
            {t('nav.more')}
          </button>
        )}
      </nav>
    </div>
  )
}
