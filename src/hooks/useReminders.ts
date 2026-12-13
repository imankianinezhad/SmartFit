import { useEffect, useRef } from 'react'
import { useI18n } from '@/i18n/I18nProvider'
import { useStore } from '@/store/AppStore'
import { useToast } from '@/components/Toast'
import { SUPPLEMENT_MAP } from '@/data/supplements'
import { isTrainingDay } from '@/engine/planner'
import { nowTime, today } from '@/lib/utils'

/** In-app reminders: checks every 30 s while the app is open; uses the Notification API when permitted. */
export function useReminders() {
  const { data } = useStore()
  const { t, tr } = useI18n()
  const toast = useToast()
  const fired = useRef<Set<string>>(new Set())
  useEffect(() => {
    if (!data.profile) return
    const tick = () => {
      const now = nowTime()
      const d = today()
      const training = isTrainingDay(d, data.profile!, data.workouts).training
      for (const s of data.supplements) {
        if (!s.active || !s.reminders) continue
        if ((s.days === 'training' && !training) || (s.days === 'rest' && training)) continue
        for (const time of s.times) {
          const key = `${s.id}-${d}-${time}`
          if (time !== now || fired.current.has(key)) continue
          if (data.supplementLogs.some((l) => l.scheduleId === s.id && l.date === d && l.time === time && l.taken)) continue
          fired.current.add(key)
          const msg = t('supp.reminder', { name: tr(SUPPLEMENT_MAP[s.supplementId]?.name), dose: s.dose })
          if (data.settings.notifications && 'Notification' in window && Notification.permission === 'granted') new Notification('SmartFit', { body: msg, icon: '/favicon.svg' })
          toast(msg, 'info')
        }
      }
    }
    tick()
    const id = window.setInterval(tick, 30000)
    return () => window.clearInterval(id)
  }, [data.supplements, data.supplementLogs, data.settings.notifications, data.profile, data.workouts, t, tr, toast])
}
