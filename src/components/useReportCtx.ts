import { useI18n } from '@/i18n/I18nProvider'
import { useStore } from '@/store/AppStore'
import type { RCtx } from './Reports'

export function useReportCtx(): RCtx {
  const { t, tr, num, date } = useI18n()
  const { data, user } = useStore()
  return { t, tr, num, date, userName: data.profile?.name || user?.name || '' }
}
