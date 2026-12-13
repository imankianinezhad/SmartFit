import { describe, expect, it } from 'vitest'
import { en } from '@/i18n/en'
import { fa } from '@/i18n/fa'
import { formatNumber, translate } from '@/i18n/I18nProvider'
import { FOODS } from '@/data/foods'
import { RECIPES } from '@/data/recipes'
import { SUPPLEMENTS } from '@/data/supplements'

const vars = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(',')

describe('i18n', () => {
  it('Persian has every key with the same placeholders', () => {
    for (const k of Object.keys(en) as (keyof typeof en)[]) {
      expect(fa[k], k).toBeTruthy()
      expect(vars(fa[k]), k).toBe(vars(en[k]))
    }
    expect(Object.keys(fa).length).toBe(Object.keys(en).length)
  })
  it('interpolates and formats Persian digits', () => {
    expect(translate('en', 'plan.days', { n: 7 })).toBe('7 days')
    expect(translate('fa', 'plan.days', { n: 7 })).toContain('روز')
    expect(formatNumber('fa', 1234)).toMatch(/[۰-۹]/)
  })
  it('all content is bilingual', () => {
    for (const f of FOODS) expect(f.name.fa, f.id).toMatch(/[؀-ۿ]/)
    for (const r of RECIPES) {
      expect(r.name.fa, r.id).toMatch(/[؀-ۿ]/)
      expect(r.steps.length, r.id).toBeGreaterThan(0)
      for (const s of r.steps) expect(s.fa, r.id).toMatch(/[؀-ۿ]/)
    }
    for (const s of SUPPLEMENTS) expect(s.warnings.fa, s.id).toMatch(/[؀-ۿ]/)
  })
})
