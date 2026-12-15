import { describe, expect, it } from 'vitest'
import { RECIPES } from '@/data/recipes'
import { FOOD_MAP } from '@/data/foods'
import { recipePerServing } from '@/engine/foods'
import { recommendRecipes } from '@/engine/planner'
import { emptyData, migrate, defaultProfile } from '@/backend/defaults'
import { COOK_GROUPS } from '@/pages/SimpleCook'

describe('quick high-protein recipes', () => {
  const quick = RECIPES.filter((r) => r.id.startsWith('qk_'))
  it('adds at least 15 quick recipes, each ≤ 20 min and ≥ 30 g protein per serving', () => {
    expect(quick.length).toBeGreaterThanOrEqual(15)
    for (const r of quick) {
      expect(r.prepMin + r.cookMin).toBeLessThanOrEqual(20)
      expect(recipePerServing(r).protein).toBeGreaterThanOrEqual(30)
      expect(r.tags).toContain('high_protein')
      expect(r.tags).toContain('quick')
      expect(r.name.fa.length).toBeGreaterThan(0)
      for (const s of r.steps) expect(s.fa.length).toBeGreaterThan(0)
    }
  })
  it('recipe ids are unique', () => {
    expect(new Set(RECIPES.map((r) => r.id)).size).toBe(RECIPES.length)
  })
  it('idle "What can I cook?" ideas list is non-trivial for common diets', () => {
    for (const diet of [['omnivore'], ['vegetarian'], ['vegan']] as const) {
      const profile = { ...defaultProfile(), diet: [...diet] }
      const ideas = recommendRecipes({ have: [], avoid: [], goal: 'weight_loss', adapt: 'weight_loss', maxMinutes: 20, minProtein: 25, profile })
      expect(ideas.length).toBeGreaterThanOrEqual(diet[0] === 'vegan' ? 1 : 8)
    }
  })
})

describe('simple mode', () => {
  it('every ingredient chip maps to real foods', () => {
    for (const g of COOK_GROUPS) for (const i of g.items) for (const id of i.ids) expect(FOOD_MAP[id], id).toBeTruthy()
  })
  it('chips find matching recipes', () => {
    const ids = COOK_GROUPS.flatMap((g) => g.items).filter((i) => ['chicken', 'onion', 'rice'].includes(i.key)).flatMap((i) => i.ids)
    const res = recommendRecipes({ have: ids, avoid: [], goal: 'healthy', adapt: null, profile: defaultProfile() }).filter((r) => r.matched.length)
    expect(res.length).toBeGreaterThan(5)
  })
  it('new and existing users default to the simple version', () => {
    expect(emptyData().settings.uiMode).toBe('simple')
    expect(migrate({ settings: { allowShareLinks: false, notifications: false } }).settings.uiMode).toBe('simple')
    expect(migrate({ settings: { allowShareLinks: false, notifications: false, uiMode: 'full' } }).settings.uiMode).toBe('full')
  })
})
