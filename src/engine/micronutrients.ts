import type { FoodLogEntry, Nutrients, Profile, SupplementScheduleItem } from '@/types'
import { FOODS } from '@/data/foods'
import { getDri, MICRO_KEYS, UL_SUPPLEMENT_ONLY, type MicroKey } from '@/data/dri'
import { emptyNutrients, scaleNutrients, sumNutrients } from './nutrition'
import { foodAllowed, foodNutrients, getFood, getRecipe, recipePerServing } from './foods'

export function entryNutrients(e: FoodLogEntry): Nutrients {
  if (e.recipeId) {
    const r = getRecipe(e.recipeId)
    return r ? scaleNutrients(recipePerServing(r, {}, e.adapt), e.servings ?? 1) : emptyNutrients()
  }
  const f = e.foodId ? getFood(e.foodId) : undefined
  return f ? foodNutrients(f, e.grams) : emptyNutrients()
}

export function dayTotals(log: FoodLogEntry[], date: string): Nutrients {
  return sumNutrients(log.filter((e) => e.date === date).map(entryNutrients))
}

export type MicroStatus = 'low' | 'borderline' | 'adequate' | 'above_ul'

export interface MicroRow {
  key: MicroKey
  intake: number
  fromSupplements: number
  rda: number
  ul?: number
  pct: number
  status: MicroStatus
  ulSupplementOnly: boolean
  sources: string[]
}

/**
 * Compare average daily intake over the days that have log entries with DRIs.
 * Status thresholds: <67% of RDA/AI = low, 67–99% = borderline. Sodium is evaluated against its CDRR (2300 mg).
 */
export function analyzeMicros(
  profile: Profile,
  log: FoodLogEntry[],
  dates: string[],
  supplements: SupplementScheduleItem[] = [],
): { rows: MicroRow[]; daysWithData: number; driLabel: string } {
  const days = dates.filter((d) => log.some((e) => e.date === d))
  const totals = days.map((d) => dayTotals(log, d))
  const avgN = totals.length ? scaleNutrients(sumNutrients(totals), 1 / totals.length) : emptyNutrients()
  const dri = getDri(profile.age, profile.sex, {
    pregnant: profile.conditions.includes('pregnancy'),
    lactating: profile.conditions.includes('breastfeeding'),
  })
  const supp: Partial<Record<MicroKey, number>> = {}
  for (const s of supplements) {
    if (!s.active || !s.nutrient) continue
    const k = s.nutrient.key as MicroKey
    if (!MICRO_KEYS.includes(k)) continue
    supp[k] = (supp[k] ?? 0) + s.nutrient.amount * Math.max(1, s.times.length)
  }
  const rows: MicroRow[] = MICRO_KEYS.map((key) => {
    const rda = dri.rda[key] ?? 0
    const ul = dri.ul[key]
    const food = avgN[key]
    const fromSupplements = supp[key] ?? 0
    const intake = food + fromSupplements
    const pct = rda ? (intake / rda) * 100 : 0
    const ulSupplementOnly = UL_SUPPLEMENT_ONLY.includes(key)
    const ulIntake = ulSupplementOnly ? fromSupplements : intake
    let status: MicroStatus = pct < 67 ? 'low' : pct < 100 ? 'borderline' : 'adequate'
    if (key === 'sodium') status = intake > 2300 ? 'above_ul' : 'adequate'
    else if (ul && ulIntake > ul) status = 'above_ul'
    return { key, intake, fromSupplements, rda, ul, pct, status, ulSupplementOnly, sources: topSources(key, profile) }
  })
  return { rows, daysWithData: days.length, driLabel: dri.label }
}

/** Top food sources (per typical serving) the profile can eat. */
export function topSources(key: MicroKey, profile: Profile, n = 5): string[] {
  if (key === 'sodium') return []
  return FOODS.filter((f) => f.category !== 'supplements' && foodAllowed(f, profile) && f.servingG >= 5)
    .map((f) => ({ id: f.id, v: foodNutrients(f, f.servingG)[key] }))
    .sort((a, b) => b.v - a.v)
    .slice(0, n)
    .map((x) => x.id)
}
