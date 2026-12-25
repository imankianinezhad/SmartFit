import { lazy, Suspense, useEffect, type ReactNode } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { I18nProvider, useI18n } from '@/i18n/I18nProvider'
import { AppStoreProvider, useStore } from '@/store/AppStore'
import { ThemeProvider } from '@/components/Theme'
import { ToastProvider } from '@/components/Toast'
import { ExportProvider } from '@/components/Export'
import { Layout } from '@/components/Layout'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import AuthPage from '@/pages/Auth'
import ProfilePage from '@/pages/Profile'
import Dashboard from '@/pages/Dashboard'
import Recipes from '@/pages/Recipes'
import SimpleCook from '@/pages/SimpleCook'
import SimplePreferences from '@/pages/SimplePreferences'
import { useUiMode } from '@/hooks/useUiMode'
import { OldData } from '@/components/OldData'
import { Button } from '@/components/ui'
import { SUITE, WORKOUT_URL } from '@/lib/suite'

const FoodLog = lazy(() => import('@/pages/FoodLog'))
const Calculator = lazy(() => import('@/pages/Calculator'))
const Foods = lazy(() => import('@/pages/Foods'))
const RecipeDetail = lazy(() => import('@/pages/RecipeDetail'))
const Planner = lazy(() => import('@/pages/Planner'))
const PlanView = lazy(() => import('@/pages/Planner').then((m) => ({ default: m.PlanView })))
const Supplements = lazy(() => import('@/pages/Supplements'))
const Vitamins = lazy(() => import('@/pages/Vitamins'))
const Workouts = lazy(() => import('@/pages/Workouts'))
const Progress = lazy(() => import('@/pages/Progress'))
const Settings = lazy(() => import('@/pages/Settings'))
const Shared = lazy(() => import('@/pages/Shared'))

function Spinner() {
  return <div className="grid min-h-[50vh] place-items-center"><Loader2 className="h-6 w-6 animate-spin text-brand-600" /></div>
}

/** Home: the cooking screen in the simple version, the dashboard in the full version. */
function Home() {
  const [mode] = useUiMode()
  return mode === 'simple' ? <SimpleCook /> : <Dashboard />
}

/** Signed in, but the data could not be read. Never show onboarding here: it would overwrite the saved profile. */
function LoadError({ error }: { error: unknown }) {
  const { t } = useI18n()
  const code = (error as { code?: string } | null)?.code
  const missing = code === 'PGRST205' || code === 'PGRST204' || code === '42P01' || code === '42703'
  return (
    <div className="grid min-h-screen place-items-center p-4 text-center">
      <div className="max-w-sm space-y-4">
        <h1 className="text-xl font-bold">{t('suite.errTitle')}</h1>
        <p className="text-slate-500">{t(missing ? 'suite.errTables' : 'suite.errText')}</p>
        <div className="flex justify-center gap-2">
          <Button onClick={() => location.reload()}>{t('suite.retry')}</Button>
          <Button variant="outline" onClick={() => location.assign(WORKOUT_URL)}>{t('nav.gym')}</Button>
        </div>
      </div>
    </div>
  )
}

function Gate({ children }: { children: ReactNode }) {
  const { ready, user, data, loadError } = useStore()
  const toLogin = SUITE && ready && !user && !loadError
  useEffect(() => { if (toLogin) location.replace(`${WORKOUT_URL}?next=nutrition`) }, [toLogin])
  if (SUITE && loadError) return <LoadError error={loadError} />
  if (!ready || toLogin) return <div className="grid min-h-screen place-items-center"><Loader2 className="h-8 w-8 animate-spin text-brand-600" /></div>
  if (!user) return <AuthPage />
  if (!data.profile) return <Layout>{SUITE && <OldData />}{(data.settings.uiMode ?? 'simple') === 'simple' ? <SimplePreferences onboarding /> : <ProfilePage onboarding />}</Layout>
  return <>{children}</>
}

export default function App() {
  return (
    <I18nProvider>
      <ThemeProvider>
        <ToastProvider>
          <AppStoreProvider>
            <ExportProvider>
              <ErrorBoundary>
                <HashRouter>
                  <Suspense fallback={<Spinner />}>
                    <Routes>
                      <Route path="/shared" element={<Shared />} />
                      <Route element={<Gate><Layout /></Gate>}>
                        <Route index element={<Home />} />
                        <Route path="dashboard" element={<Dashboard />} />
                        <Route path="cook" element={<SimpleCook />} />
                        <Route path="favorites" element={<Recipes favoritesOnly />} />
                        <Route path="preferences" element={<SimplePreferences />} />
                        <Route path="log" element={<FoodLog />} />
                        <Route path="calculator" element={<Calculator />} />
                        <Route path="foods" element={<Foods />} />
                        <Route path="recipes" element={<Recipes />} />
                        <Route path="recipes/:id" element={<RecipeDetail />} />
                        <Route path="planner" element={<Planner />} />
                        <Route path="planner/:id" element={<PlanView />} />
                        <Route path="supplements" element={<Supplements />} />
                        <Route path="vitamins" element={<Vitamins />} />
                        <Route path="workouts" element={<Workouts />} />
                        <Route path="progress" element={<Progress />} />
                        <Route path="profile" element={<ProfilePage />} />
                        <Route path="settings" element={<Settings />} />
                        <Route path="*" element={<Navigate to="/" replace />} />
                      </Route>
                    </Routes>
                  </Suspense>
                </HashRouter>
              </ErrorBoundary>
            </ExportProvider>
          </AppStoreProvider>
        </ToastProvider>
      </ThemeProvider>
    </I18nProvider>
  )
}
