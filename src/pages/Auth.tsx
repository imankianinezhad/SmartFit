import { useState, type FormEvent } from 'react'
import { z } from 'zod'
import { Sparkles, LogIn, UserPlus, ShieldCheck, Salad, CalendarDays, Pill } from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'
import type { TKey } from '@/i18n/en'
import { useStore } from '@/store/AppStore'
import { AuthError } from '@/backend/types'
import { buildDemoData, DEMO_EMAIL, DEMO_PASSWORD } from '@/store/demo'
import { Button, Card, Field, Input, Notice, Tabs } from '@/components/ui'
import { LangThemeToggles, Logo } from '@/components/Layout'

const schema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8),
  name: z.string().trim().max(60).optional(),
})

export default function AuthPage() {
  const { t, lang } = useI18n()
  const { signIn, signUp, backend, replaceAll } = useStore()
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [errors, setErrors] = useState<Record<string, TKey>>({})
  const [error, setError] = useState<TKey | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    const r = schema.safeParse({ email, password, name: mode === 'signup' ? name : undefined })
    if (!r.success) {
      const errs: Record<string, TKey> = {}
      for (const i of r.error.issues) errs[String(i.path[0])] = i.path[0] === 'email' ? 'auth.errEmail' : i.path[0] === 'password' ? 'auth.errPassword' : 'auth.errName'
      setErrors(errs)
      return
    }
    setErrors({})
    setBusy(true)
    try {
      if (mode === 'signin') await signIn(email, password)
      else await signUp(email, password, name)
    } catch (err) {
      const code = err instanceof AuthError ? err.code : 'unknown'
      if (err instanceof AuthError && err.message === 'confirm_email') setError('auth.confirmEmail')
      else setError((`auth.err_${code}`) as TKey)
    } finally {
      setBusy(false)
    }
  }

  const demo = async () => {
    setBusy(true)
    setError(null)
    try {
      try {
        await signIn(DEMO_EMAIL, DEMO_PASSWORD)
      } catch {
        await signUp(DEMO_EMAIL, DEMO_PASSWORD, lang === 'fa' ? 'سارا (نمونه)' : 'Sara (demo)')
        replaceAll(buildDemoData(lang))
      }
    } catch {
      setError('auth.err_unknown')
    } finally {
      setBusy(false)
    }
  }

  const features: [typeof Salad, TKey][] = [[Salad, 'auth.f1'], [CalendarDays, 'auth.f2'], [Pill, 'auth.f3'], [ShieldCheck, 'auth.f4']]
  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-50 via-white to-teal-50 dark:from-slate-950 dark:via-slate-950 dark:to-brand-950/30">
      <div className="mx-auto flex max-w-6xl items-center justify-between p-4"><Logo /><LangThemeToggles /></div>
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-6 lg:grid-cols-2 lg:py-16 grid-cols-1">
        <div className="animate-slide-up">
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
            {t('auth.heroTitle')} <span className="bg-gradient-to-r from-brand-600 to-teal-500 bg-clip-text text-transparent">{t('auth.heroAccent')}</span>
          </h1>
          <p className="mt-4 max-w-lg text-lg text-slate-600 dark:text-slate-300">{t('auth.heroText')}</p>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 grid-cols-1">
            {features.map(([I, k]) => (
              <li key={k} className="flex items-start gap-3 rounded-xl bg-white/70 p-3 text-sm shadow-sm dark:bg-slate-900/60">
                <I className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
                {t(k)}
              </li>
            ))}
          </ul>
        </div>
        <Card className="mx-auto w-full max-w-md p-6 shadow-xl">
          <Tabs value={mode} onChange={(m) => { setMode(m); setErrors({}); setError(null) }} className="mb-5 w-full" items={[{ value: 'signin', label: t('auth.signIn') }, { value: 'signup', label: t('auth.signUp') }]} />
          <form onSubmit={submit} className="space-y-4" noValidate>
            {mode === 'signup' && (
              <Field label={t('auth.name')} htmlFor="name" error={errors.name ? t(errors.name) : null}>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
              </Field>
            )}
            <Field label={t('auth.email')} htmlFor="email" error={errors.email ? t(errors.email) : null}>
              <Input id="email" type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" aria-invalid={!!errors.email} />
            </Field>
            <Field label={t('auth.password')} htmlFor="password" error={errors.password ? t(errors.password) : null} hint={mode === 'signup' ? t('auth.passwordHint') : undefined}>
              <Input id="password" type="password" dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} aria-invalid={!!errors.password} />
            </Field>
            {error && <Notice tone="rose">{t(error)}</Notice>}
            <Button type="submit" className="w-full" size="lg" disabled={busy}>
              {mode === 'signin' ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
              {mode === 'signin' ? t('auth.signIn') : t('auth.createAccount')}
            </Button>
          </form>
          <div className="my-4 flex items-center gap-3 text-xs text-slate-400"><div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />{t('common.or')}<div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" /></div>
          <Button variant="subtle" className="w-full" onClick={demo} disabled={busy} data-testid="demo-button">
            <Sparkles className="h-4 w-4" />
            {t('auth.demo')}
          </Button>
          <p className="mt-3 text-center text-xs text-slate-500">{t('auth.demoHint')}</p>
          <p className="mt-4 rounded-lg bg-slate-50 p-2 text-center text-xs text-slate-500 dark:bg-slate-800/60">
            {backend?.mode === 'supabase' ? t('settings.backendSupabase') : t('auth.localNote')}
          </p>
        </Card>
      </div>
      <p className="pb-6 text-center text-xs text-slate-400">{t('app.developer')}: Iman Kiani · imankiani.com · {t('app.notMedical')}</p>
    </div>
  )
}
