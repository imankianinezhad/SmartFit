import type { Allergen, DietPref, FitnessGoal, Food, Intolerance, Nutrients, Profile, Recipe, UnitId } from '@/types'
import { FOOD_MAP, SUBSTITUTIONS } from '@/data/foods'
import { RECIPE_MAP, type RecipeWithWeight } from '@/data/recipes'
import { addNutrients, emptyNutrients, scaleNutrients } from './nutrition'
import { adaptedWeightRatio, adaptIngredients } from './adapt'

export const ALL_UNITS: UnitId[] = ['g', 'kg', 'ml', 'tbsp', 'tsp', 'cup', 'bowl', 'piale', 'kafgir', 'ladle', 'slice', 'piece', 'serving', 'scoop']
export const EXACT_UNITS: UnitId[] = ['g', 'kg']

/** Generic gram equivalents used for recipes (cooked dishes) when no food-specific value exists. */
export const RECIPE_UNIT_G: Partial<Record<UnitId, number>> = { kafgir: 50, ladle: 240, piale: 150, bowl: 300, cup: 240 }

let customFoods: Record<string, Food> = {}
export function registerCustomFoods(list: Food[]) {
  customFoods = Object.fromEntries(list.map((f) => [f.id, f]))
}
export function getFood(id: string): Food | undefined {
  return FOOD_MAP[id] ?? customFoods[id]
}
export function getRecipe(id: string): RecipeWithWeight | undefined {
  return RECIPE_MAP[id]
}

export function foodUnits(f: Food): UnitId[] {
  const set = new Set<UnitId>(['g', ...(Object.keys(f.units) as UnitId[]), 'serving'])
  return ALL_UNITS.filter((u) => set.has(u))
}

export function unitGrams(f: Food, unit: UnitId): number {
  if (unit === 'serving') return f.servingG
  return f.units[unit] ?? (unit === 'g' ? 1 : unit === 'kg' ? 1000 : f.servingG)
}

export function gramsFor(f: Food, quantity: number, unit: UnitId): number {
  return Math.max(0, quantity) * unitGrams(f, unit)
}

export function foodNutrients(f: Food, grams: number): Nutrients {
  return scaleNutrients(f.per100, grams / 100)
}

// ───────────────────────── Recipes

export type Subs = Record<string, string>

/**
 * Effective ingredient list: goal adaptation first (proportions and lean swaps), then the user's own
 * substitutions (keyed by the original ingredient id, applied to the adapted amount).
 */
export function effectiveIngredients(r: Recipe, subs: Subs = {}, adapt?: FitnessGoal | null) {
  const adapted = adaptIngredients(r, adapt)
  return r.ingredients.map((orig, i) => {
    const ing = adapted[i]
    const base = { ...ing, originalId: orig.foodId, adapted: ing.grams !== orig.grams || ing.foodId !== orig.foodId }
    const to = subs[orig.foodId]
    if (!to) return { ...base, substituted: false }
    const rule = SUBSTITUTIONS.find((s) => s.from === orig.foodId && s.to === to)
    const ratio = rule?.ratio ?? 1
    const grams = ing.foodId === orig.foodId ? ing.grams : orig.grams * (ing.grams / Math.max(ing.originalGrams, 1))
    return { ...base, foodId: to, grams: Math.round(grams * ratio * 10) / 10, substituted: true }
  })
}

export function recipeTotal(r: Recipe, subs: Subs = {}, adapt?: FitnessGoal | null): Nutrients {
  return effectiveIngredients(r, subs, adapt).reduce((acc, ing) => {
    const f = getFood(ing.foodId)
    return f ? addNutrients(acc, foodNutrients(f, ing.grams)) : acc
  }, emptyNutrients())
}

export function recipePerServing(r: Recipe, subs: Subs = {}, adapt?: FitnessGoal | null): Nutrients {
  return scaleNutrients(recipeTotal(r, subs, adapt), 1 / r.servings)
}

export function recipeServingWeight(r: RecipeWithWeight, adapt?: FitnessGoal | null): number {
  const total = r.cookedWeightG ?? r.ingredients.reduce((s, i) => s + i.grams, 0)
  return Math.round((total * adaptedWeightRatio(r, adapt)) / r.servings)
}

export function recipeUnits(): UnitId[] {
  return ['serving', 'g', 'kafgir', 'ladle', 'piale', 'bowl']
}

/** Convert a quantity in a unit to number of servings of a recipe. */
export function recipeServingsFor(r: RecipeWithWeight, quantity: number, unit: UnitId, adapt?: FitnessGoal | null): number {
  if (unit === 'serving') return quantity
  const g = unit === 'g' ? quantity : unit === 'kg' ? quantity * 1000 : quantity * (RECIPE_UNIT_G[unit] ?? 100)
  return g / recipeServingWeight(r, adapt)
}

// ───────────────────────── Dietary compatibility

export interface RecipeFlags {
  allergens: Set<Allergen>
  vegetarian: boolean
  vegan: boolean
  pescatarian: boolean
  glutenFree: boolean
  dairyFree: boolean
  lowCarb: boolean
}

export function recipeFlags(r: Recipe, subs: Subs = {}): RecipeFlags {
  const allergens = new Set<Allergen>()
  let meat = false
  let fish = false
  let animal = false
  let gluten = false
  let dairy = false
  for (const ing of effectiveIngredients(r, subs)) {
    if (ing.optional) continue
    const f = getFood(ing.foodId)
    if (!f) continue
    f.allergens?.forEach((a) => allergens.add(a))
    const t = f.tags ?? []
    if (t.includes('meat')) meat = true
    if (t.includes('fish') || t.includes('shellfish')) fish = true
    if (t.includes('animal')) animal = true
    if (t.includes('gluten')) gluten = true
    if (t.includes('dairy')) dairy = true
  }
  const per = recipePerServing(r, subs)
  return {
    allergens,
    vegetarian: !meat && !fish,
    vegan: !animal,
    pescatarian: !meat,
    glutenFree: !gluten,
    dairyFree: !dairy,
    lowCarb: per.carbs <= 25,
  }
}

const INTOLERANCE_ALLERGEN: Partial<Record<Intolerance, Allergen>> = { lactose: 'dairy', gluten: 'gluten' }

export function dietOk(flags: RecipeFlags, diet: DietPref[]): boolean {
  for (const d of diet) {
    if (d === 'vegetarian' && !flags.vegetarian) return false
    if (d === 'vegan' && !flags.vegan) return false
    if (d === 'pescatarian' && !flags.pescatarian) return false
    if (d === 'gluten_free' && !flags.glutenFree) return false
    if (d === 'dairy_free' && !flags.dairyFree) return false
    if (d === 'low_carb' && !flags.lowCarb) return false
  }
  return true
}

/** True when a recipe is compatible with the profile's diet, allergies and intolerances. */
export function recipeAllowed(r: Recipe, profile: Pick<Profile, 'diet' | 'allergies' | 'intolerances'>, avoid: string[] = [], subs: Subs = {}): boolean {
  const flags = recipeFlags(r, subs)
  for (const a of profile.allergies) if (flags.allergens.has(a)) return false
  for (const i of profile.intolerances) {
    const a = INTOLERANCE_ALLERGEN[i]
    if (a && flags.allergens.has(a)) return false
  }
  if (!dietOk(flags, profile.diet)) return false
  if (avoid.length) {
    const ids = effectiveIngredients(r, subs).filter((i) => !i.optional).map((i) => i.foodId)
    if (ids.some((id) => avoid.includes(id))) return false
  }
  return true
}

export function foodAllowed(f: Food, profile: Pick<Profile, 'diet' | 'allergies' | 'intolerances'>): boolean {
  if (f.allergens?.some((a) => profile.allergies.includes(a))) return false
  const t = f.tags ?? []
  if (profile.diet.includes('vegan') && t.includes('animal')) return false
  if (profile.diet.includes('vegetarian') && (t.includes('meat') || t.includes('fish') || t.includes('shellfish'))) return false
  if (profile.diet.includes('pescatarian') && t.includes('meat')) return false
  return true
}

// ───────────────────────── Search

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[ً-ٟ‌]/g, '') // Arabic diacritics + ZWNJ
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function matches(query: string, ...fields: string[]): boolean {
  const q = normalize(query)
  if (!q) return true
  const hay = normalize(fields.join(' '))
  return q.split(' ').every((w) => hay.includes(w))
}
