import { lazy, Suspense, type ReactNode } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { I18nProvider } from '@/i18n/I18nProvider'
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

function Gate({ children }: { children: ReactNode }) {
  const { ready, user, data } = useStore()
  if (!ready) return <div className="grid min-h-screen place-items-center"><Loader2 className="h-8 w-8 animate-spin text-brand-600" /></div>
  if (!user) return <AuthPage />
  if (!data.profile) return <Layout>{(data.settings.uiMode ?? 'simple') === 'simple' ? <SimplePreferences onboarding /> : <ProfilePage onboarding />}</Layout>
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
