import { describe, expect, it } from 'vitest'
import { bmrMifflin, bmi, computeTargets, proteinDistribution, workoutKcal } from '@/engine/nutrition'
import { defaultProfile } from '@/backend/defaults'
import type { Profile } from '@/types'

const p = (o: Partial<Profile> = {}): Profile => ({ ...defaultProfile('T'), ...o })

describe('Mifflin-St Jeor BMR', () => {
  it('matches the published equation for men and women', () => {
    // 10W + 6.25H − 5A + 5 (male) / − 161 (female)
    expect(bmrMifflin(80, 180, 30, 'male')).toBeCloseTo(10 * 80 + 6.25 * 180 - 5 * 30 + 5)
    expect(bmrMifflin(60, 165, 25, 'female')).toBeCloseTo(10 * 60 + 6.25 * 165 - 5 * 25 - 161)
  })
  it('computes BMI', () => {
    expect(bmi(72, 165)).toBeCloseTo(26.4, 1)
  })
})

describe('computeTargets', () => {
  it('TDEE = BMR × activity factor and goal deficit applied', () => {
    const t = computeTargets(p({ goal: 'maintenance', activity: 'moderate' }))
    expect(t.tdee).toBe(Math.round(bmrMifflin(80, 175, 30, 'male') * 1.55))
    expect(Math.abs(t.calories - t.tdee)).toBeLessThanOrEqual(5)
    const loss = computeTargets(p({ goal: 'weight_loss' }))
    expect(loss.calories).toBeLessThan(loss.tdee)
    expect(loss.tdee - loss.calories).toBeLessThanOrEqual(1000)
    const gain = computeTargets(p({ goal: 'muscle_gain' }))
    expect(gain.calories).toBeGreaterThan(gain.tdee)
  })

  it('macros add up to calories (within rounding)', () => {
    for (const goal of ['weight_loss', 'fat_loss', 'muscle_gain', 'maintenance', 'healthy'] as const) {
      const t = computeTargets(p({ goal }))
      const kcal = t.proteinG * 4 + t.carbsG * 4 + t.fatG * 9
      expect(Math.abs(kcal - t.calories) / t.calories).toBeLessThan(0.03)
      expect(t.fiberG).toBe(Math.round((t.calories / 1000) * 14))
    }
  })

  it('protein sits inside the goal range', () => {
    const t = computeTargets(p({ goal: 'fat_loss', weightKg: 80, resistanceDaysPerWeek: 4 }))
    expect(t.proteinPerKg).toBeGreaterThanOrEqual(1.6)
    expect(t.proteinPerKg).toBeLessThanOrEqual(2.2)
    expect(t.proteinG).toBeGreaterThanOrEqual(t.proteinRange[0] - 5)
    expect(t.proteinG).toBeLessThanOrEqual(t.proteinRange[1] + 5)
  })

  it('uses a reference weight for BMI ≥ 30', () => {
    const t = computeTargets(p({ weightKg: 120, heightCm: 170, targetWeightKg: 80 }))
    expect(t.proteinRefWeight).toBeLessThan(120)
    expect(t.proteinRefWeight).toBeCloseTo(80, 0)
  })

  it('applies calorie floors', () => {
    const t = computeTargets(p({ sex: 'female', weightKg: 48, heightCm: 150, age: 60, activity: 'sedentary', goal: 'weight_loss', targetWeightKg: 46 }))
    expect(t.calories).toBeGreaterThanOrEqual(1200)
  })

  it('never applies a deficit for pregnancy, minors, underweight or ED history', () => {
    const cases: Partial<Profile>[] = [
      { conditions: ['pregnancy'], sex: 'female' },
      { age: 16 },
      { weightKg: 50, heightCm: 180 },
      { conditions: ['eating_disorder_history'] },
    ]
    for (const c of cases) {
      const t = computeTargets(p({ goal: 'weight_loss', ...c }))
      expect(t.goalAdjustPct).toBe(0)
      expect(t.warnings.length).toBeGreaterThan(0)
    }
  })

  it('limits protein for kidney disease', () => {
    const t = computeTargets(p({ goal: 'muscle_gain', conditions: ['kidney_disease'] }))
    expect(t.proteinPerKg).toBeLessThanOrEqual(0.8)
    expect(t.warnings.some((w) => w.code === 'kidney')).toBe(true)
  })

  it('training and rest days average to the daily target', () => {
    const prof = p({ exerciseDaysPerWeek: 4 })
    const base = computeTargets(prof).calories
    const tr = computeTargets(prof, { trainingDay: true }).calories
    const rs = computeTargets(prof, { trainingDay: false }).calories
    expect(tr).toBeGreaterThan(rs)
    expect(Math.abs((tr * 4 + rs * 3) / 7 - base)).toBeLessThan(15)
  })

  it('respects user overrides and flags mismatched macros', () => {
    const t = computeTargets(p({ overrides: { calories: 2000, proteinG: 300, carbsG: 300, fatG: 100 } }))
    expect(t.calories).toBe(2000)
    expect(t.proteinG).toBe(300)
    expect(t.warnings.some((w) => w.code === 'macro_mismatch')).toBe(true)
  })

  it('water: custom target wins, auto target is bounded', () => {
    expect(computeTargets(p({ waterTargetMl: 2500 })).waterMl).toBe(2500)
    const w = computeTargets(p()).waterMl
    expect(w).toBeGreaterThanOrEqual(1500)
    expect(w).toBeLessThanOrEqual(5000)
  })
})

describe('protein distribution & workouts', () => {
  it('splits protein across meals and sums to total', () => {
    const d = proteinDistribution(150)
    expect(d.reduce((s, x) => s + x.grams, 0)).toBeGreaterThanOrEqual(148)
    expect(d.reduce((s, x) => s + x.grams, 0)).toBeLessThanOrEqual(152)
    expect(d.map((x) => x.key)).toEqual(['breakfast', 'lunch', 'dinner', 'snacks'])
  })
  it('workout kcal scales with duration', () => {
    expect(workoutKcal('strength', 'moderate', 60, 80)).toBeGreaterThan(workoutKcal('strength', 'moderate', 30, 80))
  })
})
