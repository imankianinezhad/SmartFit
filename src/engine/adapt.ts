import type { FitnessGoal, Food, Profile, Recipe } from '@/types'
import { FOOD_MAP } from '@/data/foods'

/**
 * Goal-adapted recipes.
 *
 * Each recipe has an original version and, for goals that call for it, an adapted version with the same dish
 * but different proportions: for weight/fat loss less rice, bread, oil, butter, nuts, cheese and sugar, more lean
 * protein and vegetables, and leaner swaps (e.g. chicken thigh → breast, yogurt → Greek yogurt). For muscle gain
 * more protein and slightly more starch. Maintenance keeps the original.
 *
 * The adaptation is stored with each log entry / plan item (`adapt`), so changing your goal later never rewrites
 * your history.
 */

export type Role = 'starch' | 'fat' | 'nuts' | 'sugar' | 'cheese' | 'lean_protein' | 'fatty_protein' | 'veg' | 'other'

const STARCH_IDS = new Set(['potato', 'sweet_potato', 'corn'])
const SUGAR_IDS = new Set(['honey', 'dates', 'raisins', 'barberries', 'cranberries', 'pom_molasses'])
const CHEESE_IDS = new Set(['feta', 'mozzarella', 'cheddar', 'parmesan'])
const LEAN_DAIRY_IDS = new Set(['greek_yogurt', 'cottage_cheese', 'skim_milk', 'egg_whites'])
/** Flavourings stay as they are – scaling them changes taste without changing nutrition meaningfully. */
const FLAVOUR_IDS = new Set(['garlic', 'ginger', 'tomato_paste', 'fenugreek_dried', 'dried_lime', 'lemon_juice', 'lime_juice', 'saffron', 'turmeric', 'soy_sauce', 'broth', 'salsa', 'herbs', 'dill', 'green_onion'])

export function roleOf(f: Food): Role {
  if (FLAVOUR_IDS.has(f.id)) return 'other'
  if (f.group === 'grains' || STARCH_IDS.has(f.id)) return 'starch'
  if (f.group === 'fats') return 'fat'
  if (f.group === 'nuts') return 'nuts'
  if (SUGAR_IDS.has(f.id) || f.group === 'sweeteners') return 'sugar'
  if (CHEESE_IDS.has(f.id)) return 'cheese'
  if (LEAN_DAIRY_IDS.has(f.id)) return 'lean_protein'
  if (f.group === 'protein' || f.group === 'plant_protein' || f.group === 'supplement') return f.per100.fat <= 5 ? 'lean_protein' : 'fatty_protein'
  if (f.group === 'vegetables') return 'veg'
  return 'other'
}

type Factors = Partial<Record<Role, number>>

export const GOAL_FACTORS: Partial<Record<FitnessGoal, Factors>> = {
  // For weight/fat loss the protein factors are solved per recipe (see solveFactors).
  weight_loss: { starch: 0.5, fat: 0.4, nuts: 0.5, sugar: 0.5, cheese: 0.5, veg: 1.4 },
  fat_loss: { starch: 0.6, fat: 0.45, nuts: 0.6, sugar: 0.6, cheese: 0.6, veg: 1.3 },
  muscle_gain: { starch: 1.1, fat: 0.9, lean_protein: 1.3, fatty_protein: 1.15 },
  healthy: { starch: 0.9, fat: 0.7, sugar: 0.8, cheese: 0.8, veg: 1.2 },
}

/** Leaner swaps that keep the dish recognisable (and keep the same diet category). */
const LEAN_SWAPS: Record<string, string> = {
  chicken_thigh: 'chicken_breast',
  lamb: 'beef_stew',
  yogurt: 'greek_yogurt',
  milk: 'skim_milk',
  butter: 'olive_oil',
}
const SWAP_GOALS: FitnessGoal[] = ['weight_loss', 'fat_loss']

/**
 * For weight/fat loss, protein is raised as far as possible (lean up to +60%, fattier cuts up to +20%) while the
 * serving stays below a calorie cap (85% / 90% of the original) and never gains fat or carbohydrate. Result is cached per recipe.
 */
const LOSS_LIMITS: Partial<Record<FitnessGoal, { kcalCap: number; maxLean: number; maxFatty: number }>> = {
  weight_loss: { kcalCap: 0.85, maxLean: 1.6, maxFatty: 1.2 },
  fat_loss: { kcalCap: 0.9, maxLean: 1.7, maxFatty: 1.25 },
}
const solved = new Map<string, Factors>()

function totals(list: { foodId: string; grams: number }[]) {
  let kcal = 0, fat = 0, carbs = 0
  for (const i of list) {
    const f = FOOD_MAP[i.foodId]
    if (!f) continue
    kcal += (f.per100.kcal * i.grams) / 100
    fat += (f.per100.fat * i.grams) / 100
    carbs += (f.per100.carbs * i.grams) / 100
  }
  return { kcal, fat, carbs }
}

function factorsFor(r: Recipe, goal: FitnessGoal): Factors | undefined {
  const base = GOAL_FACTORS[goal]
  const lim = LOSS_LIMITS[goal]
  if (!base || !lim) return base
  const key = `${r.id}:${goal}`
  const hit = solved.get(key)
  if (hit) return hit
  const orig = totals(r.ingredients)
  let best: Factors = { ...base, lean_protein: 1, fatty_protein: 1, veg: 1 }
  search: for (const veg of [base.veg ?? 1, 1]) {
    for (let m = lim.maxLean; m >= 1 - 1e-9; m -= 0.05) {
      const f: Factors = { ...base, veg, lean_protein: m, fatty_protein: Math.min(m, lim.maxFatty) }
      const t = totals(scaleIngredients(r, goal, f))
      if (t.kcal <= orig.kcal * lim.kcalCap + 0.5 && t.fat <= orig.fat + 0.05 && t.carbs <= orig.carbs + 0.05) { best = f; break search }
    }
  }
  solved.set(key, best)
  return best
}

/** Vegetables are only increased when they are a real component (not a garnish). */
const MIN_VEG_G = 80

export interface AdaptChange {
  originalId: string
  foodId: string
  fromG: number
  toG: number
  swapped: boolean
}

export function goalHasAdaptation(goal: FitnessGoal | null | undefined): goal is FitnessGoal {
  return !!goal && !!GOAL_FACTORS[goal]
}

/** The adaptation to apply for this profile, or null when it is off or the goal keeps recipes unchanged. */
export function adaptFor(profile: Pick<Profile, 'goal' | 'adaptRecipes'> | null | undefined): FitnessGoal | null {
  if (!profile || profile.adaptRecipes === false) return null
  return goalHasAdaptation(profile.goal) ? profile.goal : null
}

/** Ingredient list (grams for the whole recipe) after applying the goal adaptation. */
export function adaptIngredients(r: Recipe, goal: FitnessGoal | null | undefined): (Recipe['ingredients'][number] & { adaptedFrom?: string; originalGrams: number })[] {
  const factors = goal ? factorsFor(r, goal) : undefined
  if (!factors || !goal) return r.ingredients.map((i) => ({ ...i, originalGrams: i.grams }))
  return scaleIngredients(r, goal, factors)
}

function scaleIngredients(r: Recipe, goal: FitnessGoal, factors: Factors): (Recipe['ingredients'][number] & { adaptedFrom?: string; originalGrams: number })[] {
  const swap = SWAP_GOALS.includes(goal)
  return r.ingredients.map((ing) => {
    let foodId = ing.foodId
    if (swap && LEAN_SWAPS[foodId] && FOOD_MAP[LEAN_SWAPS[foodId]]) foodId = LEAN_SWAPS[foodId]
    const f = FOOD_MAP[foodId]
    if (!f) return { ...ing, originalGrams: ing.grams }
    const role = roleOf(f)
    let k = factors[role] ?? 1
    if (role === 'veg' && ing.grams < MIN_VEG_G) k = 1
    const grams = ing.grams >= 1 ? Math.max(1, Math.round(ing.grams * k)) : ing.grams
    return { ...ing, foodId, grams, adaptedFrom: foodId !== ing.foodId ? ing.foodId : undefined, originalGrams: ing.grams }
  })
}

export function adaptChanges(r: Recipe, goal: FitnessGoal | null | undefined): AdaptChange[] {
  return adaptIngredients(r, goal)
    .map((i, idx) => ({ originalId: r.ingredients[idx].foodId, foodId: i.foodId, fromG: i.originalGrams, toG: i.grams, swapped: !!i.adaptedFrom }))
    .filter((c) => c.swapped || Math.abs(c.toG - c.fromG) >= 1)
}

/** Dry grains/legumes swell when cooked; used to estimate the adapted cooked weight. */
const COOKED_YIELD: Record<string, number> = { basmati_raw: 2.8, lentils: 2.5, split_peas: 2.4, bulgur: 2.6, quinoa: 2.7, ww_pasta: 2.3, linguine: 2.3, oats: 2.5 }

export function adaptedWeightRatio(r: Recipe, goal: FitnessGoal | null | undefined): number {
  if (!goal || !GOAL_FACTORS[goal]) return 1
  const ad = adaptIngredients(r, goal)
  let a = 0, o = 0
  r.ingredients.forEach((ing, i) => {
    o += ing.grams * (COOKED_YIELD[ing.foodId] ?? 1)
    a += ad[i].grams * (COOKED_YIELD[ad[i].foodId] ?? 1)
  })
  return o ? a / o : 1
}
