import { useMemo } from 'react'
import { Upload } from 'lucide-react'
import type { UserData } from '@/types'
import { localAccounts } from '@/backend/local'
import { migrate } from '@/backend/defaults'
import { useI18n } from '@/i18n/I18nProvider'
import { useStore } from '@/store/AppStore'
import { Button, Card, CardBody } from './ui'
import { useToast } from './Toast'

/** First visit after the merge: bring over data from the earlier, device-only version. */
export function OldData() {
  const { t } = useI18n()
  const { replaceAll } = useStore()
  const toast = useToast()
  const old = useMemo(localAccounts, [])
  const restore = async (f?: File) => {
    if (!f) return
    try {
      const p = JSON.parse(await f.text())
      const d = p?.data ?? p
      if (!d || typeof d !== 'object' || !('foodLog' in d)) throw new Error('bad')
      replaceAll(migrate(d as Partial<UserData>))
      toast(t('settings.imported'))
    } catch { toast(t('settings.importError'), 'error') }
  }
  return (
    <Card className="mx-auto mb-4 max-w-2xl" data-testid="old-data">
      <CardBody className="space-y-3">
        {old.length > 0 && <div className="font-medium">{t('suite.oldTitle')}</div>}
        {old.map((a, i) => (
          <div key={i} className="flex items-center justify-between gap-3">
            <span className="min-w-0 truncate text-sm"><bdi>{a.label}</bdi></span>
            <Button onClick={() => { replaceAll(a.data); toast(t('settings.imported')) }}>{t('suite.oldMove')}</Button>
          </div>
        ))}
        <label className="flex cursor-pointer items-center justify-center gap-2 text-sm font-medium text-brand-700 dark:text-brand-300">
          <Upload className="h-4 w-4" />{t('suite.backup')}
          <input type="file" accept="application/json,.json" className="sr-only" onChange={(e) => void restore(e.target.files?.[0])} />
        </label>
      </CardBody>
    </Card>
  )
}
