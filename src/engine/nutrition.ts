import type { ActivityLevel, FitnessGoal, MealSlot, Nutrients, Profile } from '@/types'
import { NUTRIENT_ORDER } from '@/data/foods'

// ───────────────────────── Nutrient vector helpers

export function emptyNutrients(): Nutrients {
  const n = {} as Nutrients
  NUTRIENT_ORDER.forEach((k) => (n[k] = 0))
  return n
}

export function scaleNutrients(n: Nutrients, factor: number): Nutrients {
  const out = {} as Nutrients
  NUTRIENT_ORDER.forEach((k) => (out[k] = n[k] * factor))
  return out
}

export function addNutrients(a: Nutrients, b: Nutrients): Nutrients {
  const out = {} as Nutrients
  NUTRIENT_ORDER.forEach((k) => (out[k] = a[k] + b[k]))
  return out
}

export function sumNutrients(list: Nutrients[]): Nutrients {
  return list.reduce(addNutrients, emptyNutrients())
}

// ───────────────────────── Energy

export const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  very: 1.725,
  extreme: 1.9,
}

/** Mifflin-St Jeor (1990) resting energy expenditure, kcal/day. */
export function bmrMifflin(weightKg: number, heightCm: number, age: number, sex: Profile['sex']): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age
  return sex === 'male' ? base + 5 : base - 161
}

export function bmi(weightKg: number, heightCm: number): number {
  const m = heightCm / 100
  return weightKg / (m * m)
}

/** Goal-based energy adjustment as a fraction of TDEE. */
export const GOAL_ADJUST: Record<FitnessGoal, number> = {
  weight_loss: -0.2,
  fat_loss: -0.15,
  muscle_gain: 0.1,
  maintenance: 0,
  healthy: 0,
}

/** Protein ranges in g per kg of reference body weight. */
export const PROTEIN_RANGES: Record<FitnessGoal, [number, number]> = {
  weight_loss: [1.2, 1.6],
  fat_loss: [1.6, 2.2],
  muscle_gain: [1.6, 2.2],
  maintenance: [1.2, 1.6],
  healthy: [0.8, 1.2],
}

export interface Warning {
  code:
    | 'underweight_loss'
    | 'pregnancy'
    | 'breastfeeding'
    | 'kidney'
    | 'minor'
    | 'diabetes'
    | 'eating_disorder'
    | 'floor'
    | 'macro_mismatch'
    | 'senior'
}

export interface Targets {
  bmr: number
  tdee: number
  activityFactor: number
  goalAdjustPct: number
  calories: number
  calculatedCalories: number
  proteinG: number
  proteinRange: [number, number] // grams
  proteinPerKg: number
  proteinRefWeight: number
  carbsG: number
  fatG: number
  fiberG: number
  waterMl: number
  bmi: number
  proteinPerMeal: [number, number] // grams, 0.4–0.55 g/kg
  warnings: Warning[]
  overridden: { calories: boolean; protein: boolean; carbs: boolean; fat: boolean }
}

const round = (x: number, step = 1) => Math.round(x / step) * step

/**
 * Compute personalised daily targets. Assumptions are documented in the Calculator page and README.
 */
export function computeTargets(p: Profile, opts: { trainingDay?: boolean } = {}): Targets {
  const warnings: Warning[] = []
  const bmrVal = bmrMifflin(p.weightKg, p.heightCm, p.age, p.sex)
  const factor = ACTIVITY_FACTORS[p.activity]
  const tdee = bmrVal * factor
  const b = bmi(p.weightKg, p.heightCm)

  const pregnant = p.conditions.includes('pregnancy')
  const lactating = p.conditions.includes('breastfeeding')
  const kidney = p.conditions.includes('kidney_disease')
  const ed = p.conditions.includes('eating_disorder_history')

  let adjust = GOAL_ADJUST[p.goal]
  // Safety rules: no deficit for pregnancy/breastfeeding, minors, underweight people, or ED history.
  if (adjust < 0 && (pregnant || lactating || p.age < 18 || b < 18.5 || ed)) {
    if (b < 18.5) warnings.push({ code: 'underweight_loss' })
    adjust = 0
  }
  if (pregnant) warnings.push({ code: 'pregnancy' })
  if (lactating) warnings.push({ code: 'breastfeeding' })
  if (p.age < 18) warnings.push({ code: 'minor' })
  if (p.age >= 65) warnings.push({ code: 'senior' })
  if (ed) warnings.push({ code: 'eating_disorder' })
  if (p.conditions.includes('diabetes')) warnings.push({ code: 'diabetes' })

  let kcal = tdee * (1 + adjust)
  // Deficit cap ~1000 kcal/day, and calorie floors commonly used without medical supervision.
  kcal = Math.max(kcal, tdee - 1000)
  if (lactating) kcal += 330 // approx. extra needs in first 6 months (IOM EER)
  const floor = p.sex === 'male' ? 1500 : 1200
  if (kcal < floor) {
    kcal = floor
    warnings.push({ code: 'floor' })
  }
  // Training days: modest +5% when the user trains (planner balances the weekly average).
  if (opts.trainingDay !== undefined && p.exerciseDaysPerWeek > 0 && p.exerciseDaysPerWeek < 7) {
    const td = p.exerciseDaysPerWeek
    const up = 0.05
    const down = (up * td) / (7 - td)
    kcal *= opts.trainingDay ? 1 + up : 1 - down
  }
  const calculatedCalories = round(kcal, 10)
  const calories = p.overrides.calories ? p.overrides.calories : calculatedCalories

  // Protein: reference weight = current weight, or for BMI ≥ 30 the weight at BMI 25 (or target if higher).
  const hM = p.heightCm / 100
  const refWeight = b >= 30 ? Math.max(25 * hM * hM, p.targetWeightKg) : p.weightKg
  let [lo, hi] = PROTEIN_RANGES[p.goal]
  if (p.goal === 'weight_loss' && p.resistanceDaysPerWeek >= 2) [lo, hi] = [1.6, 2.0]
  if (p.goal === 'healthy' && p.resistanceDaysPerWeek >= 2) [lo, hi] = [1.2, 1.6]
  if (p.age >= 65) lo = Math.max(lo, 1.0)
  if (pregnant || lactating) lo = Math.max(lo, 1.1)
  if (kidney) {
    ;[lo, hi] = [0.6, 0.8]
    warnings.push({ code: 'kidney' })
  }
  // Position within range by resistance-training frequency (0 → low end, 5+ → near top).
  const pos = Math.min(1, p.resistanceDaysPerWeek / 5)
  const perKg = lo + (hi - lo) * (kidney ? 1 : 0.25 + 0.6 * pos)
  const calcProtein = round(perKg * refWeight, 5)
  const proteinG = p.overrides.proteinG ? p.overrides.proteinG : calcProtein

  // Fat: 25–30% of energy depending on goal, never below 0.6 g/kg.
  const fatPct = p.goal === 'muscle_gain' ? 0.25 : p.goal === 'fat_loss' || p.goal === 'weight_loss' ? 0.27 : 0.3
  const calcFat = Math.max((calories * fatPct) / 9, 0.6 * p.weightKg)
  const fatG = p.overrides.fatG ? p.overrides.fatG : round(calcFat)
  const calcCarbs = Math.max(0, (calories - proteinG * 4 - fatG * 9) / 4)
  const carbsG = p.overrides.carbsG ? p.overrides.carbsG : round(calcCarbs)

  if (p.overrides.proteinG || p.overrides.carbsG || p.overrides.fatG) {
    const macroKcal = proteinG * 4 + carbsG * 4 + fatG * 9
    if (Math.abs(macroKcal - calories) > calories * 0.07) warnings.push({ code: 'macro_mismatch' })
  }

  const fiberG = round((calories / 1000) * 14)

  // Beverage water: 35 ml/kg baseline + ~500 ml per hour of average daily exercise.
  const avgDailyExerciseH = (p.exerciseDaysPerWeek * p.workoutMinutes) / 60 / 7
  let water = 35 * p.weightKg + 500 * avgDailyExerciseH * 1.5
  if (pregnant) water += 300
  if (lactating) water += 700
  water = Math.min(Math.max(water, 1500), 5000)
  const waterMl = p.waterTargetMl ?? round(water, 50)

  return {
    bmr: round(bmrVal),
    tdee: round(tdee),
    activityFactor: factor,
    goalAdjustPct: adjust * 100,
    calories,
    calculatedCalories,
    proteinG,
    proteinRange: [round(lo * refWeight), round(hi * refWeight)],
    proteinPerKg: Math.round(perKg * 100) / 100,
    proteinRefWeight: Math.round(refWeight * 10) / 10,
    carbsG,
    fatG,
    fiberG,
    waterMl,
    bmi: Math.round(b * 10) / 10,
    proteinPerMeal: [round(0.4 * refWeight), round(0.55 * refWeight)],
    warnings,
    overridden: {
      calories: !!p.overrides.calories,
      protein: !!p.overrides.proteinG,
      carbs: !!p.overrides.carbsG,
      fat: !!p.overrides.fatG,
    },
  }
}

/** Share of daily protein per meal group for display. */
export const PROTEIN_SPLIT: { key: 'breakfast' | 'lunch' | 'dinner' | 'snacks'; pct: number; slots: MealSlot[] }[] = [
  { key: 'breakfast', pct: 0.25, slots: ['breakfast'] },
  { key: 'lunch', pct: 0.3, slots: ['lunch'] },
  { key: 'dinner', pct: 0.3, slots: ['dinner'] },
  { key: 'snacks', pct: 0.15, slots: ['morning_snack', 'afternoon_snack', 'pre_workout', 'post_workout', 'evening_snack'] },
]

export function proteinDistribution(totalG: number) {
  return PROTEIN_SPLIT.map((s) => ({ ...s, grams: Math.round(totalG * s.pct) }))
}

/** Approximate MET values for estimating workout energy expenditure (Compendium of Physical Activities). */
export const METS: Record<string, Record<'low' | 'moderate' | 'high', number>> = {
  strength: { low: 3.5, moderate: 5, high: 6 },
  cardio: { low: 4, moderate: 7, high: 10 },
  hiit: { low: 6, moderate: 8, high: 10 },
  mixed: { low: 4, moderate: 6, high: 8 },
  sports: { low: 4.5, moderate: 7, high: 9 },
  yoga: { low: 2.5, moderate: 3, high: 4 },
  none: { low: 1, moderate: 1, high: 1 },
}

export function workoutKcal(type: string, intensity: 'low' | 'moderate' | 'high', minutes: number, weightKg: number) {
  const met = METS[type]?.[intensity] ?? 5
  // Net energy above resting (MET-1)
  return Math.round(((met - 1) * 3.5 * weightKg * minutes) / 200)
}

/** Workout-nutrition guidance numbers (ISSN nutrient timing position stand; ACSM fluid guidance). */
export function workoutGuidance(weightKg: number, durationMin: number, intensity: 'low' | 'moderate' | 'high') {
  const intense = intensity === 'high' || durationMin >= 75
  return {
    preCarbs: [Math.round(0.5 * weightKg), Math.round((intense ? 1.5 : 1) * weightKg)] as [number, number],
    preProtein: [Math.round(0.25 * weightKg), Math.round(0.4 * weightKg)] as [number, number],
    postProtein: [Math.round(0.25 * weightKg), Math.round(0.4 * weightKg)] as [number, number],
    postCarbs: [Math.round(0.5 * weightKg), Math.round((intense ? 1.2 : 0.8) * weightKg)] as [number, number],
    fluidBeforeMl: [Math.round(5 * weightKg), Math.round(7 * weightKg)] as [number, number],
    fluidDuringMlPerH: [400, 800] as [number, number],
    electrolytes: durationMin >= 75,
  }
}
