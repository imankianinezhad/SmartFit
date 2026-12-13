import { AlertTriangle } from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'
import type { TKey } from '@/i18n/en'
import { useTargets } from '@/store/AppStore'
import { Notice } from '@/components/ui'

export function WarningsList() {
  const { t } = useI18n()
  const tg = useTargets()
  if (!tg.warnings.length) return null
  return (
    <div className="space-y-2">
      {tg.warnings.map((w) => (
        <Notice key={w.code} tone={['kidney', 'pregnancy', 'eating_disorder', 'underweight_loss', 'minor'].includes(w.code) ? 'rose' : 'amber'} icon={<AlertTriangle className="h-4 w-4" />}>
          {t(`warn.${w.code}` as TKey)}
        </Notice>
      ))}
    </div>
  )
}
