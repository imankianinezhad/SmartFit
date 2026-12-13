import { expect, test } from '@playwright/test'

const ROUTES = ['', 'log', 'calculator', 'foods', 'recipes', 'recipes/ghormeh_sabzi', 'planner', 'supplements', 'vitamins', 'workouts', 'progress', 'profile', 'settings']

for (const lang of ['en', 'fa'] as const) {
  test(`every page renders without errors (${lang})`, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    await page.goto('/')
    await page.evaluate((l) => localStorage.setItem('smartfit:prefs', JSON.stringify({ lang: l })), lang)
    await page.reload()
    await page.getByTestId('demo-button').click()
    await expect(page.locator('h1')).toBeVisible()
    for (const r of ROUTES) {
      await page.goto('/#/' + r)
      await expect(page.locator('main h1').first()).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.dir)).toBe(lang === 'fa' ? 'rtl' : 'ltr')
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      expect(overflow, `horizontal overflow on ${r}`).toBeLessThanOrEqual(2)
    }
    expect(errors).toEqual([])
  })
}
