import { describe, expect, it } from 'vitest'
import { dayNutrients, generatePlan, groceryList, isTrainingDay, mulberry32, recommendRecipes, regenerateDay, replaceMeal, slotsForDay } from '@/engine/planner'
import { computeTargets } from '@/engine/nutrition'
import { getRecipe, recipeAllowed } from '@/engine/foods'
import { defaultProfile } from '@/backend/defaults'
import type { Profile } from '@/types'

const prof: Profile = { ...defaultProfile('T'), mealSlots: ['breakfast', 'lunch', 'afternoon_snack', 'dinner'] }

describe('planner', () => {
  it('rng is deterministic', () => {
    const a = mulberry32(42), b = mulberry32(42)
    expect([a(), a(), a()]).toEqual([b(), b(), b()])
  })

  it.each([7, 14, 30])('generates a %i-day plan near the targets', (len) => {
    const plan = generatePlan({ profile: prof, startDate: '2026-01-05', length: len, name: 'x', seed: 7 })
    expect(plan.days).toHaveLength(len)
    for (const d of plan.days) {
      const tg = computeTargets(prof, { trainingDay: d.training })
      const n = dayNutrients(d)
      expect(Math.abs(n.kcal - tg.calories) / tg.calories, `${d.date} kcal`).toBeLessThan(0.15)
      expect(n.protein, `${d.date} protein`).toBeGreaterThan(tg.proteinG * 0.8)
      expect(d.meals.length).toBeGreaterThanOrEqual(3)
    }
    const trainingDays = plan.days.slice(0, 7).filter((d) => d.training).length
    expect(trainingDays).toBe(prof.exerciseDaysPerWeek)
  })

  it('offers variety across a week', () => {
    const plan = generatePlan({ profile: prof, startDate: '2026-01-05', length: 7, name: 'x', seed: 3 })
    const dinners = plan.days.map((d) => d.meals.find((m) => m.slot === 'dinner')?.items[0]?.refId)
    expect(new Set(dinners).size).toBeGreaterThanOrEqual(5)
  })

  it('respects diet restrictions', () => {
    const veg: Profile = { ...prof, diet: ['vegetarian'] }
    const plan = generatePlan({ profile: veg, startDate: '2026-01-05', length: 7, name: 'v', seed: 1 })
    for (const d of plan.days) for (const m of d.meals) for (const it of m.items) {
      if (it.kind === 'recipe') expect(recipeAllowed(getRecipe(it.refId)!, veg), it.refId).toBe(true)
    }
  })

  it('adds workout meals on training days only when they fit', () => {
    const slotsT = slotsForDay(prof, true, 2400, '18:00').map((s) => s.slot)
    const slotsR = slotsForDay(prof, false, 2400).map((s) => s.slot)
    expect(slotsR).not.toContain('pre_workout')
    expect(slotsT.includes('pre_workout') || slotsT.includes('post_workout')).toBe(true)
  })

  it('replaces a meal and regenerates a day', () => {
    const plan = generatePlan({ profile: prof, startDate: '2026-01-05', length: 7, name: 'x', seed: 9 })
    const d0 = plan.days[0]
    const lunch = d0.meals.find((m) => m.slot === 'lunch')!
    const replaced = replaceMeal(d0, 'lunch', prof, 123)
    expect(replaced.meals.find((m) => m.slot === 'lunch')!.items[0].refId).not.toBe(lunch.items[0].refId)
    const regen = regenerateDay(plan, 2, prof)
    expect(regen.days[2]).not.toEqual(plan.days[2])
    expect(regen.days[0]).toEqual(plan.days[0])
  })

  it('builds a grocery list of raw ingredients', () => {
    const plan = generatePlan({ profile: prof, startDate: '2026-01-05', length: 7, name: 'x', seed: 2 })
    const all = groceryList(plan)
    const one = groceryList(plan, [0])
    expect(all.length).toBeGreaterThan(one.length)
    for (const l of all) expect(l.grams).toBeGreaterThan(0)
  })

  it('training-day pattern follows logged workouts when present', () => {
    expect(isTrainingDay('2026-01-07', prof, [{ id: 'w', date: '2026-01-07', type: 'strength', durationMin: 45, intensity: 'moderate', muscles: [], time: '07:00' }]).training).toBe(true)
  })

  it('recommends recipes using available ingredients and filters', () => {
    const recs = recommendRecipes({ profile: prof, goal: prof.goal, have: ['chicken_breast', 'rice_cooked'], avoid: [], minProtein: 25 })
    expect(recs.length).toBeGreaterThan(0)
    for (const r of recs) expect(r.per.protein).toBeGreaterThanOrEqual(25)
    expect(recs[0].matched.length).toBeGreaterThan(0)
  })
})
