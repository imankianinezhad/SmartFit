import type { DayPlan, FitnessGoal, MealPlan, MealSlot, MealType, Nutrients, PlanItem, PlannedMeal, Profile, Recipe, WorkoutLog } from '@/types'
import { RECIPES, type RecipeWithWeight } from '@/data/recipes'
import { addNutrients, computeTargets, emptyNutrients, scaleNutrients } from './nutrition'
import { adaptFor } from './adapt'
import { effectiveIngredients, foodAllowed, foodNutrients, getFood, getRecipe, recipeAllowed, recipePerServing } from './foods'
import { addDays, uid } from '@/lib/utils'

// ───────────────────────── Seeded RNG

export function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ───────────────────────── Slots

export const SLOT_ORDER: MealSlot[] = ['breakfast', 'morning_snack', 'lunch', 'afternoon_snack', 'pre_workout', 'post_workout', 'dinner', 'evening_snack']

export const SLOT_WEIGHT: Record<MealSlot, number> = {
  breakfast: 0.25,
  morning_snack: 0.1,
  lunch: 0.3,
  afternoon_snack: 0.1,
  pre_workout: 0.1,
  post_workout: 0.15,
  dinner: 0.27,
  evening_snack: 0.07,
}

export const DEFAULT_SLOT_TIMES: Record<MealSlot, string> = {
  breakfast: '07:30',
  morning_snack: '10:30',
  lunch: '13:00',
  afternoon_snack: '16:00',
  pre_workout: '17:00',
  post_workout: '19:00',
  dinner: '20:00',
  evening_snack: '22:00',
}

const SLOT_MEALTYPE: Record<MealSlot, MealType> = {
  breakfast: 'breakfast',
  morning_snack: 'snack',
  lunch: 'lunch',
  afternoon_snack: 'snack',
  pre_workout: 'snack',
  post_workout: 'snack',
  dinner: 'dinner',
  evening_snack: 'snack',
}

const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}
const toTime = (min: number) => {
  const m = ((Math.round(min) % 1440) + 1440) % 1440
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

/** Decide which meals a day needs. Pre/post-workout meals replace the snack closest to the workout. */
export function slotsForDay(profile: Profile, training: boolean, kcal: number, workoutTime?: string): { slot: MealSlot; time: string }[] {
  let slots = SLOT_ORDER.filter((s) => s !== 'pre_workout' && s !== 'post_workout' && profile.mealSlots.includes(s))
  if (!slots.includes('breakfast') && !slots.includes('lunch') && !slots.includes('dinner')) slots = ['breakfast', 'lunch', 'dinner']
  // Avoid unnecessary snacks for low energy budgets.
  if (kcal < 1600) slots = slots.filter((s) => s !== 'evening_snack' && s !== 'morning_snack')
  const times: Partial<Record<MealSlot, string>> = {}
  for (const s of SLOT_ORDER) times[s] = profile.mealTimes[s] ?? DEFAULT_SLOT_TIMES[s]
  if (training) {
    const wt = toMin(workoutTime || profile.workoutTime || '18:00')
    const dur = profile.workoutMinutes || 60
    times.pre_workout = toTime(wt - 75)
    times.post_workout = toTime(wt + dur + 30)
    const snackToDrop: MealSlot = wt < 12 * 60 ? 'morning_snack' : wt < 18 * 60 ? 'afternoon_snack' : 'evening_snack'
    slots = slots.filter((s) => s !== snackToDrop)
    // Drop pre-workout if a main meal is within 2–3 h before training; it already fuels the session.
    const mainBefore = slots.some((s) => ['breakfast', 'lunch', 'dinner'].includes(s) && wt - toMin(times[s]!) >= 60 && wt - toMin(times[s]!) <= 150)
    if (!mainBefore) slots.push('pre_workout')
    // Post-workout: skip when a main meal follows within 90 min (that meal becomes the recovery meal).
    const mainAfter = slots.some((s) => ['breakfast', 'lunch', 'dinner'].includes(s) && toMin(times[s]!) - (wt + dur) >= 0 && toMin(times[s]!) - (wt + dur) <= 90)
    if (!mainAfter) slots.push('post_workout')
  }
  return slots
    .map((slot) => ({ slot, time: times[slot]! }))
    .sort((a, b) => toMin(a.time) - toMin(b.time))
}

// ───────────────────────── Scoring helpers

export function itemNutrients(item: PlanItem): Nutrients {
  if (item.kind === 'recipe') {
    const r = getRecipe(item.refId)
    return r ? scaleNutrients(recipePerServing(r, item.subs, item.adapt), item.amount) : emptyNutrients()
  }
  const f = getFood(item.refId)
  return f ? foodNutrients(f, item.amount) : emptyNutrients()
}

export function mealNutrients(m: PlannedMeal): Nutrients {
  return m.items.reduce((acc, it) => addNutrients(acc, itemNutrients(it)), emptyNutrients())
}

export function dayNutrients(d: DayPlan): Nutrients {
  return d.meals.reduce((acc, m) => addNutrients(acc, mealNutrients(m)), emptyNutrients())
}

const PANTRY = new Set(['olive_oil', 'canola_oil', 'turmeric', 'saffron', 'garlic', 'lemon_juice', 'broth', 'soy_sauce', 'honey', 'tomato_paste', 'butter', 'lime_juice'])

/** Fraction of a recipe's non-pantry ingredients the user already has. */
export function coverage(r: Recipe, have: string[]): { ratio: number; missing: string[]; matched: string[] } {
  const core = r.ingredients.filter((i) => !i.optional && !PANTRY.has(i.foodId))
  if (!core.length) return { ratio: 1, missing: [], matched: [] }
  const matched = core.filter((i) => have.includes(i.foodId)).map((i) => i.foodId)
  const missing = core.filter((i) => !have.includes(i.foodId)).map((i) => i.foodId)
  return { ratio: matched.length / core.length, missing, matched }
}

/**
 * How well one serving fits the goal (0–1). Weight/fat loss reward a high protein share, fibre, fewer calories
 * per serving and a lower share of energy from fat and carbohydrate.
 */
export function goalFit(per: Nutrients, goal: FitnessGoal): number {
  const kcal = Math.max(per.kcal, 1)
  const pShare = (per.protein * 4) / kcal
  const fShare = (per.fat * 9) / kcal
  const cShare = (per.carbs * 4) / kcal
  const fiber = Math.min(1, per.fiber / 8)
  const lowKcal = per.kcal <= 450 ? 1 : per.kcal >= 750 ? 0 : (750 - per.kcal) / 300
  const lowFat = fShare <= 0.25 ? 1 : fShare >= 0.45 ? 0 : (0.45 - fShare) / 0.2
  const lowCarb = cShare <= 0.35 ? 1 : cShare >= 0.6 ? 0 : (0.6 - cShare) / 0.25
  switch (goal) {
    case 'weight_loss':
      return Math.min(1, pShare / 0.35) * 0.35 + lowKcal * 0.2 + lowFat * 0.15 + lowCarb * 0.15 + fiber * 0.15
    case 'fat_loss':
      return Math.min(1, pShare / 0.4) * 0.45 + lowKcal * 0.15 + lowFat * 0.15 + lowCarb * 0.1 + fiber * 0.15
    case 'muscle_gain':
      return Math.min(1, pShare / 0.3) * 0.8 + 0.2 * Math.min(1, per.kcal / 600)
    default:
      return Math.min(1, pShare / 0.25) * 0.5 + fiber * 0.5
  }
}

// ───────────────────────── Recommendation engine

export interface RecommendInput {
  have: string[]
  avoid: string[]
  goal: FitnessGoal
  maxKcal?: number
  minProtein?: number
  maxMinutes?: number
  mealType?: MealType | 'any'
  cuisine?: string
  profile: Pick<Profile, 'diet' | 'allergies' | 'intolerances' | 'equipment'>
  /** Goal adaptation to evaluate recipes with (null = original recipes). */
  adapt?: FitnessGoal | null
}

export interface Recommendation {
  recipe: RecipeWithWeight
  per: Nutrients
  score: number
  coverage: number
  missing: string[]
  matched: string[]
}

export function recommendRecipes(input: RecommendInput): Recommendation[] {
  const out: Recommendation[] = []
  for (const r of RECIPES) {
    if (input.mealType && input.mealType !== 'any' && !r.mealTypes.includes(input.mealType)) continue
    if (input.cuisine && input.cuisine !== 'any' && r.cuisine !== input.cuisine) continue
    if (!recipeAllowed(r, input.profile, input.avoid)) continue
    if (input.maxMinutes && r.prepMin + r.cookMin > input.maxMinutes) continue
    const per = recipePerServing(r, {}, input.adapt)
    if (input.maxKcal && per.kcal > input.maxKcal) continue
    if (input.minProtein && per.protein < input.minProtein) continue
    const cov = coverage(r, input.have)
    const eqOk = !r.equipment?.length || !input.profile.equipment.length || r.equipment.some((e) => input.profile.equipment.includes(e))
    const score = (input.have.length ? cov.ratio * 0.55 : 0) + goalFit(per, input.goal) * (input.have.length ? 0.4 : 0.9) + (eqOk ? 0.05 : -0.1)
    out.push({ recipe: r, per, score, coverage: cov.ratio, missing: cov.missing, matched: cov.matched })
  }
  return out.sort((a, b) => b.score - a.score)
}

// ───────────────────────── Daily planner

export interface PlanContext {
  profile: Profile
  have?: string[]
  used?: Map<string, number>
  recent?: string[]
  rng: () => number
}

const roundQ = (x: number) => Math.round(x * 4) / 4

function candidatesFor(slot: MealSlot, ctx: PlanContext) {
  const mt = SLOT_MEALTYPE[slot]
  return RECIPES.filter((r) => r.mealTypes.includes(mt) && recipeAllowed(r, ctx.profile))
}

function pickRecipe(slot: MealSlot, kcalTarget: number, proteinTarget: number, ctx: PlanContext, exclude: Set<string>) {
  const cands = candidatesFor(slot, ctx).filter((r) => !exclude.has(r.id))
  const adapt = adaptFor(ctx.profile)
  const scored = cands.map((r) => {
    const per = recipePerServing(r, {}, adapt)
    const maxS = SLOT_MEALTYPE[slot] === 'snack' ? 2 : 2.5
    const servings = Math.min(maxS, Math.max(0.5, roundQ(kcalTarget / Math.max(per.kcal, 1))))
    const kcal = per.kcal * servings
    const protein = per.protein * servings
    const kcalErr = Math.abs(kcal - kcalTarget) / Math.max(kcalTarget, 1)
    const protErr = Math.max(0, proteinTarget - protein) / Math.max(proteinTarget, 1)
    // Too much protein crowds out carbs/fat and exceeds the evidence-based range; tolerate up to +25%.
    const protExcess = Math.max(0, protein - proteinTarget * 1.25) / Math.max(proteinTarget, 1)
    let score = 1 - kcalErr * 1.2 - protErr * 1.0 - protExcess * 0.8 + goalFit(per, ctx.profile.goal) * 0.6
    if (slot === 'pre_workout') score += (per.carbs * 4) / Math.max(per.kcal, 1) * 0.6 - (per.fat * 9) / Math.max(per.kcal, 1) * 0.5
    if (slot === 'post_workout') score += Math.min(1, protein / 25) * 0.5
    const usedCount = ctx.used?.get(r.id) ?? 0
    score -= usedCount * 0.35
    if (ctx.recent?.includes(r.id)) score -= 0.8
    if (ctx.have?.length) score += coverage(r, ctx.have).ratio * 0.5
    if (r.equipment?.length && ctx.profile.equipment.length && !r.equipment.some((e) => ctx.profile.equipment.includes(e))) score -= 0.5
    score += ctx.rng() * 0.25
    return { r, servings, score }
  })
  scored.sort((a, b) => b.score - a.score)
  const top = scored.slice(0, 3)
  return top.length ? top[Math.floor(ctx.rng() * top.length)] : undefined
}

export interface GenerateDayInput {
  date: string
  training: boolean
  workoutTime?: string
}

export function generateDay(input: GenerateDayInput, ctx: PlanContext): DayPlan {
  const t = computeTargets(ctx.profile, { trainingDay: input.training })
  const slots = slotsForDay(ctx.profile, input.training, t.calories, input.workoutTime)
  const totalW = slots.reduce((s, x) => s + SLOT_WEIGHT[x.slot], 0)
  const used = new Set<string>()
  const meals: PlannedMeal[] = []
  for (const { slot, time } of slots) {
    const share = SLOT_WEIGHT[slot] / totalW
    const pick = pickRecipe(slot, t.calories * share, t.proteinG * share, ctx, used)
    if (!pick) {
      meals.push({ slot, time, items: [] })
      continue
    }
    used.add(pick.r.id)
    ctx.used?.set(pick.r.id, (ctx.used.get(pick.r.id) ?? 0) + 1)
    meals.push({ slot, time, items: [{ kind: 'recipe', refId: pick.r.id, amount: pick.servings, adapt: adaptFor(ctx.profile) }] })
  }
  const day: DayPlan = { date: input.date, training: input.training, workoutTime: input.training ? input.workoutTime || ctx.profile.workoutTime : undefined, targetKcal: t.calories, targetProtein: t.proteinG, meals }
  balanceDay(day, ctx.profile)
  return day
}

/** Top up protein if short, then scale main meals so calories land within ~5% of target. */
export function balanceDay(day: DayPlan, profile: Profile) {
  let tot = dayNutrients(day)
  const gap = day.targetProtein - tot.protein
  if (gap > 15) {
    const topUp = ['whey_isolate', 'greek_yogurt', 'cottage_cheese', 'egg_whites', 'edamame', 'tofu']
      .map((id) => getFood(id)!)
      .find((f) => f && foodAllowed(f, profile))
    if (topUp) {
      const grams = Math.min(topUp.id === 'whey_isolate' ? 30 : 250, Math.round(((gap * 100) / topUp.per100.protein) / 5) * 5)
      const target = day.meals.find((m) => m.slot === 'post_workout') ?? day.meals.find((m) => m.slot.includes('snack')) ?? day.meals[day.meals.length - 1]
      if (target && grams > 0) target.items.push({ kind: 'food', refId: topUp.id, amount: grams })
    }
    tot = dayNutrients(day)
  }
  const factor = day.targetKcal / Math.max(tot.kcal, 1)
  if (Math.abs(factor - 1) > 0.05) {
    for (const m of day.meals) {
      if (!['breakfast', 'lunch', 'dinner'].includes(m.slot)) continue
      for (const it of m.items) if (it.kind === 'recipe') it.amount = Math.max(0.5, Math.min(3, roundQ(it.amount * factor)))
    }
  }
  limitProtein(day, profile)
}

/** Fibre-rich carbohydrate sides used to replace excess protein calories. */
const CARB_SIDES: { id: string; slots: MealSlot[]; maxG: number }[] = [
  { id: 'berries', slots: ['morning_snack', 'afternoon_snack', 'evening_snack', 'breakfast'], maxG: 200 },
  { id: 'apple', slots: ['morning_snack', 'afternoon_snack', 'evening_snack', 'pre_workout'], maxG: 200 },
  { id: 'banana', slots: ['pre_workout', 'breakfast', 'morning_snack', 'afternoon_snack'], maxG: 150 },
  { id: 'brown_rice_cooked', slots: ['lunch', 'dinner', 'post_workout'], maxG: 200 },
  { id: 'oats', slots: ['breakfast'], maxG: 60 },
]

/**
 * Keep protein within ~+20% of the target: when recipes are very protein-dense, shrink the protein-heaviest
 * servings and make up the calories with fruit or whole grains the profile can eat.
 */
function limitProtein(day: DayPlan, profile: Profile) {
  let tot = dayNutrients(day)
  if (tot.protein <= day.targetProtein * 1.2) return
  const recipeItems = day.meals.flatMap((m) => m.items.filter((i) => i.kind === 'recipe').map((it) => ({ it, n: itemNutrients(it) })))
  recipeItems.sort((a, b) => b.n.protein / Math.max(b.n.kcal, 1) - a.n.protein / Math.max(a.n.kcal, 1))
  for (const { it } of recipeItems) {
    if (tot.protein <= day.targetProtein * 1.12) break
    const before = it.amount
    it.amount = Math.max(0.5, roundQ(it.amount * 0.75))
    if (it.amount !== before) tot = dayNutrients(day)
  }
  let gap = day.targetKcal - tot.kcal
  for (const side of CARB_SIDES) {
    if (gap < 60) break
    const f = getFood(side.id)
    if (!f || !foodAllowed(f, profile)) continue
    const meal = day.meals.find((m) => side.slots.includes(m.slot) && !m.items.some((i) => i.refId === side.id))
    if (!meal) continue
    const grams = Math.min(side.maxG, Math.round((gap * 100) / f.per100.kcal / 10) * 10)
    if (grams < 30) continue
    meal.items.push({ kind: 'food', refId: side.id, amount: grams })
    gap -= (f.per100.kcal * grams) / 100
  }
}

/** Replace a single meal with a different recipe (or a chosen one). */
export function replaceMeal(day: DayPlan, slot: MealSlot, profile: Profile, seed: number, recipeId?: string): DayPlan {
  const ctx: PlanContext = { profile, rng: mulberry32(seed) }
  const next: DayPlan = structuredClone(day)
  const meal = next.meals.find((m) => m.slot === slot)
  if (!meal) return day
  const before = mealNutrients(meal)
  const exclude = new Set(next.meals.flatMap((m) => m.items.filter((i) => i.kind === 'recipe').map((i) => i.refId)))
  let item: PlanItem | undefined
  if (recipeId) {
    const r = getRecipe(recipeId)
    if (r) {
      const adapt = adaptFor(profile)
      const per = recipePerServing(r, {}, adapt)
      item = { kind: 'recipe', refId: r.id, adapt, amount: Math.max(0.5, Math.min(3, roundQ((before.kcal || day.targetKcal * SLOT_WEIGHT[slot]) / per.kcal))) }
    }
  } else {
    const pick = pickRecipe(slot, before.kcal || day.targetKcal * SLOT_WEIGHT[slot], before.protein || day.targetProtein * SLOT_WEIGHT[slot], ctx, exclude)
    if (pick) item = { kind: 'recipe', refId: pick.r.id, amount: pick.servings, adapt: adaptFor(profile) }
  }
  if (item) meal.items = [item]
  return next
}

// ───────────────────────── Multi-day planner

const TRAINING_PATTERNS: Record<number, number[]> = {
  0: [], 1: [3], 2: [2, 5], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 4, 5], 6: [1, 2, 3, 4, 5, 6], 7: [0, 1, 2, 3, 4, 5, 6],
}

export function isTrainingDay(date: string, profile: Profile, workouts: WorkoutLog[] = []): { training: boolean; time?: string } {
  const w = workouts.find((x) => x.date === date)
  if (w) return { training: true, time: w.time }
  const dow = new Date(date + 'T12:00:00').getDay()
  const pattern = TRAINING_PATTERNS[Math.max(0, Math.min(7, profile.exerciseDaysPerWeek))]
  return { training: pattern.includes(dow), time: profile.workoutTime }
}

export function generatePlan(opts: { profile: Profile; startDate: string; length: number; name: string; seed?: number; workouts?: WorkoutLog[]; have?: string[] }): MealPlan {
  const seed = opts.seed ?? Math.floor(Math.random() * 1e9)
  const ctx: PlanContext = { profile: opts.profile, used: new Map(), recent: [], rng: mulberry32(seed), have: opts.have }
  const days: DayPlan[] = []
  for (let i = 0; i < opts.length; i++) {
    const date = addDays(opts.startDate, i)
    const td = isTrainingDay(date, opts.profile, opts.workouts)
    const day = generateDay({ date, training: td.training, workoutTime: td.time }, ctx)
    days.push(day)
    // Avoid repeating main dishes from the previous 2 days.
    const prev = days.slice(-2).flatMap((d) => d.meals.filter((m) => ['lunch', 'dinner', 'breakfast'].includes(m.slot)).flatMap((m) => m.items.map((it) => it.refId)))
    ctx.recent = prev
  }
  return { id: uid(), name: opts.name, createdAt: new Date().toISOString(), startDate: opts.startDate, length: opts.length, days, grocery: {}, seed }
}

export function regenerateDay(plan: MealPlan, index: number, profile: Profile, workouts: WorkoutLog[] = []): MealPlan {
  const day = plan.days[index]
  const others = plan.days.filter((_, i) => Math.abs(i - index) <= 2 && i !== index)
  const recent = others.flatMap((d) => d.meals.flatMap((m) => m.items.map((it) => it.refId)))
  const ctx: PlanContext = { profile, used: new Map(), recent, rng: mulberry32(Date.now() % 1e9) }
  const td = isTrainingDay(day.date, profile, workouts)
  const next = structuredClone(plan)
  next.days[index] = generateDay({ date: day.date, training: day.training ?? td.training, workoutTime: day.workoutTime ?? td.time }, ctx)
  return next
}

// ───────────────────────── Grocery list

export interface GroceryLine {
  key: string
  foodId: string
  grams: number
  category: string
}

export function groceryList(plan: MealPlan, dayIndexes?: number[]): GroceryLine[] {
  const totals = new Map<string, number>()
  plan.days.forEach((d, i) => {
    if (dayIndexes && !dayIndexes.includes(i)) return
    for (const m of d.meals)
      for (const it of m.items) {
        if (it.kind === 'food') totals.set(it.refId, (totals.get(it.refId) ?? 0) + it.amount)
        else {
          const r = getRecipe(it.refId)
          if (!r) continue
          for (const ing of effectiveIngredients(r, it.subs, it.adapt)) {
            const g = (ing.grams / r.servings) * it.amount
            totals.set(ing.foodId, (totals.get(ing.foodId) ?? 0) + g)
          }
        }
      }
  })
  const lines: GroceryLine[] = []
  totals.forEach((grams, foodId) => {
    const f = getFood(foodId)
    if (!f) return
    lines.push({ key: foodId, foodId, grams: Math.ceil(grams), category: f.category })
  })
  return lines.sort((a, b) => a.category.localeCompare(b.category) || b.grams - a.grams)
}
