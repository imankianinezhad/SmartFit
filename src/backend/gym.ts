import type { WorkoutLog } from '@/types'

/**
 * Read-only view of the workout app's sessions as SmartFit workouts, so training days, targets and
 * reports use what was actually logged there. These rows are never written back.
 */
export const GYM_PREFIX = 'gym:'
export const isGym = (id: string) => id.startsWith(GYM_PREFIX)

export interface GymSession { date: string; day: number; data: { c?: Record<string, boolean>; w?: Record<string, unknown[]>; cd?: { m?: string | number } } | null }

/** Planned sets per exercise, by program day (same order as the workout app). */
const SETS = [
  [3, 3, 3, 3, 3, 3, 3, 2, 3, 0],
  [3, 3, 3, 3, 3, 3, 3, 3, 2, 3, 0],
  [3, 3, 3, 3, 3, 3, 3, 3, 2, 3, 0],
  [2, 2, 3, 3, 4, 4, 3, 3, 2, 2, 0],
]

export function gymToWorkout(s: GymSession, time: string): WorkoutLog | null {
  const plan = SETS[s.day]
  if (!plan || !s.data) return null
  const cardio = Math.max(0, Number(s.data.cd?.m) || 0)
  let sets = 0
  plan.forEach((n, i) => {
    if (!n) return
    const logged = (Array.isArray(s.data!.w?.[i]) ? s.data!.w![i] : []).filter((x) => Number(x) > 0).length
    sets += s.data!.c?.[i] ? Math.max(n, logged) : logged
  })
  const durationMin = Math.round(cardio + sets * (s.day === 3 ? 1.5 : 2.5))
  if (durationMin < 1) return null
  return {
    id: `${GYM_PREFIX}${s.date}:${s.day}`,
    date: s.date,
    time,
    type: sets ? (cardio ? 'mixed' : 'strength') : 'cardio',
    durationMin: Math.min(600, durationMin),
    intensity: s.day === 3 && sets ? 'high' : 'moderate',
    muscles: sets ? ['full_body'] : [],
  }
}
