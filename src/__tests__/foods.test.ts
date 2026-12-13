import { describe, expect, it } from 'vitest'
import { FOODS, FOOD_MAP, SUBSTITUTIONS, substitutesFor } from '@/data/foods'
import { RECIPES } from '@/data/recipes'
import { foodNutrients, foodUnits, gramsFor, getRecipe, matches, recipeAllowed, recipeFlags, recipePerServing, recipeServingsFor, recipeTotal, unitGrams } from '@/engine/foods'
import { defaultProfile } from '@/backend/defaults'

describe('food database', () => {
  it('has unique ids and sane macros', () => {
    expect(new Set(FOODS.map((f) => f.id)).size).toBe(FOODS.length)
    for (const f of FOODS) {
      const n = f.per100
      expect(n.protein + n.carbs + n.fat, f.id).toBeLessThanOrEqual(101)
      // Atwater check (fibre ≈ 2 kcal/g): kcal should roughly match macros.
      const est = n.protein * 4 + Math.max(0, n.carbs - n.fiber) * 4 + n.fiber * 2 + n.fat * 9
      if (est > 40) expect(Math.abs(n.kcal - est) / est, f.id).toBeLessThan(0.3)
      expect(f.name.en && f.name.fa, f.id).toBeTruthy()
    }
  })
  it('every recipe ingredient exists in the database', () => {
    for (const r of RECIPES) for (const i of r.ingredients) expect(FOOD_MAP[i.foodId], `${r.id}:${i.foodId}`).toBeDefined()
  })
  it('includes the required Iranian dishes', () => {
    const ids = ['ghormeh_sabzi', 'gheimeh', 'fesenjan', 'zereshk_polo', 'baghali_polo', 'adas_polo', 'loobia_polo', 'tahchin', 'joojeh_kabab', 'koobideh', 'abgoosht', 'ash_reshteh', 'mirza_ghasemi', 'kookoo_sabzi', 'dolmeh']
    for (const id of ids) expect(getRecipe(id), id).toBeDefined()
  })
  it('every substitution points to real foods', () => {
    for (const s of SUBSTITUTIONS) {
      expect(FOOD_MAP[s.from], s.from).toBeDefined()
      expect(FOOD_MAP[s.to], s.to).toBeDefined()
    }
    expect(substitutesFor('barberries').length).toBeGreaterThan(0)
  })
})

describe('units & serving sizes', () => {
  const rice = FOOD_MAP['rice_cooked']
  it('grams are exact and kg converts ×1000', () => {
    expect(gramsFor(rice, 150, 'g')).toBe(150)
    expect(gramsFor(rice, 0.2, 'kg')).toBe(200)
  })
  it('household units resolve to positive gram weights', () => {
    for (const f of FOODS) for (const u of foodUnits(f)) expect(unitGrams(f, u), `${f.id}:${u}`).toBeGreaterThan(0)
  })
  it('nutrients scale linearly with grams', () => {
    const a = foodNutrients(rice, 100)
    const b = foodNutrients(rice, 250)
    expect(b.kcal).toBeCloseTo(a.kcal * 2.5)
    expect(b.protein).toBeCloseTo(a.protein * 2.5)
  })
  it('recipe servings: per-serving × servings = total', () => {
    for (const r of RECIPES.slice(0, 20)) {
      const t = recipeTotal(r)
      const s = recipePerServing(r)
      expect(s.kcal * r.servings).toBeCloseTo(t.kcal, 3)
    }
    const r = getRecipe('ghormeh_sabzi')!
    expect(recipeServingsFor(r, 2, 'serving')).toBe(2)
  })
})

describe('substitutions & filtering', () => {
  it('replacing an ingredient changes nutrition', () => {
    const r = RECIPES.find((x) => x.ingredients.some((i) => i.foodId === 'rice_cooked'))!
    const before = recipeTotal(r)
    const after = recipeTotal(r, { rice_cooked: 'brown_rice_cooked' })
    expect(after.fiber).toBeGreaterThan(before.fiber)
  })
  it('vegan diet excludes animal recipes, allergy filters apply', () => {
    const vegan = { ...defaultProfile(), diet: ['vegan' as const] }
    expect(recipeAllowed(getRecipe('joojeh_kabab')!, vegan)).toBe(false)
    const allowed = RECIPES.filter((r) => recipeAllowed(r, vegan))
    expect(allowed.length).toBeGreaterThan(0)
    for (const r of allowed) expect(recipeFlags(r).vegan).toBe(true)
    const nut = { ...defaultProfile(), allergies: ['nuts' as const] }
    expect(recipeAllowed(getRecipe('fesenjan')!, nut)).toBe(false)
  })
  it('search matches English and Persian, normalising Arabic letters', () => {
    expect(matches('برنج', 'Rice', 'برنج سفید')).toBe(true)
    expect(matches('كباب', 'Kabab', 'کباب')).toBe(true)
    expect(matches('rice', 'Cooked rice', '')).toBe(true)
  })
})
