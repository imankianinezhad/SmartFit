import { Component, type ReactNode } from 'react'
import { useI18n } from '@/i18n/I18nProvider'
import { Button } from './ui'

function Fallback({ error, reset }: { error: Error; reset: () => void }) {
  const { t } = useI18n()
  return (
    <div className="grid min-h-screen place-items-center p-6 text-center">
      <div className="max-w-md space-y-3">
        <div className="text-4xl">🥗</div>
        <h1 className="text-xl font-semibold">{t('error.title')}</h1>
        <p className="text-sm text-slate-500">{t('error.text')}</p>
        <pre className="overflow-auto rounded-lg bg-slate-100 p-2 text-start text-xs dark:bg-slate-800">{error.message}</pre>
        <Button onClick={reset}>{t('error.reload')}</Button>
      </div>
    </div>
  )
}

export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  componentDidCatch(error: Error) {
    console.error('[SmartFit]', error)
  }
  render() {
    if (this.state.error) return <Fallback error={this.state.error} reset={() => { this.setState({ error: null }); location.hash = '#/' }} />
    return this.props.children
  }
}
