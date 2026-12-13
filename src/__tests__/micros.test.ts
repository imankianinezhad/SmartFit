import { describe, expect, it } from 'vitest'
import { getDri, MICRO_KEYS } from '@/data/dri'
import { analyzeMicros } from '@/engine/micronutrients'
import { defaultProfile } from '@/backend/defaults'
import type { FoodLogEntry } from '@/types'

describe('DRIs', () => {
  it('returns age/sex-specific values from Health Canada tables', () => {
    const m = getDri(30, 'male'), f = getDri(30, 'female')
    expect(f.rda.iron).toBe(18)
    expect(m.rda.iron).toBe(8)
    expect(getDri(60, 'female').rda.calcium).toBe(1200)
    expect(getDri(30, 'female', { pregnant: true }).rda.folate).toBe(600)
    expect(m.ul.vitD).toBe(100)
    for (const k of MICRO_KEYS) expect(m.rda[k], k).toBeGreaterThan(0)
  })
})

describe('analyzeMicros', () => {
  const prof = { ...defaultProfile('T'), age: 30, sex: 'female' as const }
  const entry = (date: string, foodId: string, grams: number): FoodLogEntry => ({ id: date + foodId, date, slot: 'lunch', foodId, quantity: grams, unit: 'g', grams, createdAt: '' })

  it('averages only over days with logs and flags low nutrients', () => {
    const log = [entry('2026-01-01', 'rice_cooked', 300), entry('2026-01-02', 'rice_cooked', 300)]
    const res = analyzeMicros(prof, log, ['2026-01-01', '2026-01-02', '2026-01-03'])
    expect(res.daysWithData).toBe(2)
    const vitC = res.rows.find((r) => r.key === 'vitC')!
    expect(vitC.status).toBe('low')
    expect(vitC.sources.length).toBeGreaterThan(0)
  })

  it('flags supplement doses above the UL, and supplement-only ULs ignore food', () => {
    const log = [entry('2026-01-01', 'rice_cooked', 200)]
    const res = analyzeMicros(prof, log, ['2026-01-01'], [
      { id: 's', supplementId: 'vitamin_d', brand: '', dose: '', times: ['08:00'], days: 'daily', reminders: false, active: true, notes: '', nutrient: { key: 'vitD', amount: 150 } },
    ])
    expect(res.rows.find((r) => r.key === 'vitD')!.status).toBe('above_ul')
    expect(res.rows.find((r) => r.key === 'magnesium')!.ulSupplementOnly).toBe(true)
  })
})
