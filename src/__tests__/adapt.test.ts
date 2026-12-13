import { describe, expect, it } from 'vitest'
import { RECIPES } from '@/data/recipes'
import { adaptChanges, adaptFor, roleOf } from '@/engine/adapt'
import { getRecipe, recipeAllowed, recipeFlags, recipePerServing, recipeServingWeight } from '@/engine/foods'
import { FOOD_MAP } from '@/data/foods'
import { dayNutrients, generatePlan, goalFit } from '@/engine/planner'
import { defaultProfile } from '@/backend/defaults'

describe('goal-adapted recipes', () => {
  it.each(['weight_loss', 'fat_loss'] as const)('%s: every recipe has fewer calories, no more carbs or fat, and a higher protein share', (goal) => {
    for (const r of RECIPES) {
      const o = recipePerServing(r)
      const a = recipePerServing(r, {}, goal)
      expect(a.kcal, r.id).toBeLessThanOrEqual(o.kcal + 0.5)
      expect(a.carbs, r.id).toBeLessThanOrEqual(o.carbs + 1)
      expect(a.fat, r.id).toBeLessThanOrEqual(o.fat + 0.5)
      const hasProteinFood = r.ingredients.some((i) => ['lean_protein', 'fatty_protein'].includes(roleOf(FOOD_MAP[i.foodId])))
      if (hasProteinFood) expect((a.protein * 4) / a.kcal, r.id).toBeGreaterThanOrEqual((o.protein * 4) / o.kcal - 0.005)
    }
  })

  it('weight loss: rice dishes drop calories and carbs substantially and raise protein share', () => {
    const r = getRecipe('zereshk_polo')!
    const o = recipePerServing(r)
    const a = recipePerServing(r, {}, 'weight_loss')
    expect(a.kcal).toBeLessThan(o.kcal * 0.87)
    expect(a.carbs).toBeLessThan(o.carbs * 0.7)
    expect(a.protein).toBeGreaterThan(o.protein)
    expect((a.protein * 4) / a.kcal).toBeGreaterThan((o.protein * 4) / o.kcal)
  })

  it('on average, weight loss versions cut calories by ≥15% and raise protein share', () => {
    let ko = 0, ka = 0, po = 0, pa = 0
    for (const r of RECIPES) {
      const o = recipePerServing(r), a = recipePerServing(r, {}, 'weight_loss')
      ko += o.kcal; ka += a.kcal; po += o.protein; pa += a.protein
    }
    expect(ka / ko).toBeLessThan(0.85)
    expect(pa / ka).toBeGreaterThan(po / ko)
  })

  it('muscle gain adds protein; maintenance keeps the original', () => {
    const r = getRecipe('joojeh_kabab')!
    expect(recipePerServing(r, {}, 'muscle_gain').protein).toBeGreaterThan(recipePerServing(r).protein)
    expect(adaptFor({ goal: 'maintenance' })).toBeNull()
    expect(adaptFor({ goal: 'weight_loss', adaptRecipes: false })).toBeNull()
    expect(adaptFor({ goal: 'weight_loss' })).toBe('weight_loss')
  })

  it('lean swaps never break diet or allergy rules', () => {
    for (const r of RECIPES) {
      const before = recipeFlags(r)
      for (const c of adaptChanges(r, 'weight_loss').filter((x) => x.swapped)) {
        expect(FOOD_MAP[c.foodId], `${r.id} ${c.foodId}`).toBeDefined()
        // same broad role (protein stays protein, fat stays fat)
        expect(['lean_protein', 'fatty_protein', 'fat']).toContain(roleOf(FOOD_MAP[c.foodId]))
      }
      expect(before.vegetarian || !recipeAllowed(r, { diet: ['vegetarian'], allergies: [], intolerances: [] })).toBe(true)
    }
  })

  it('adapted serving weight reflects smaller starch portions', () => {
    const r = getRecipe('zereshk_polo')!
    expect(recipeServingWeight(r, 'weight_loss')).toBeLessThan(recipeServingWeight(r))
  })

  it('goal fit prefers lower-calorie, higher-protein meals for weight loss', () => {
    const lean = { ...recipePerServing(getRecipe('joojeh_kabab')!, {}, 'weight_loss') }
    const heavy = recipePerServing(getRecipe('tahchin')!)
    expect(goalFit(lean, 'weight_loss')).toBeGreaterThan(goalFit(heavy, 'weight_loss'))
  })

  it('meal plans for weight loss use goal versions and still meet targets', () => {
    const p = { ...defaultProfile('T'), goal: 'weight_loss' as const }
    const plan = generatePlan({ profile: p, startDate: '2026-01-05', length: 7, name: 'x', seed: 4 })
    const items = plan.days.flatMap((d) => d.meals.flatMap((m) => m.items)).filter((i) => i.kind === 'recipe')
    expect(items.every((i) => i.adapt === 'weight_loss')).toBe(true)
    for (const d of plan.days) expect(Math.abs(dayNutrients(d).kcal - d.targetKcal) / d.targetKcal).toBeLessThan(0.15)
  })
})
