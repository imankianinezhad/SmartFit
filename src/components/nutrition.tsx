import { useMemo, useState, type ReactNode } from 'react'
import { Search, Plus, Info } from 'lucide-react'
import type { FitnessGoal, Food, Nutrients, Recipe, UnitId } from '@/types'
import { useI18n } from '@/i18n/I18nProvider'
import type { TKey } from '@/i18n/en'
import { FOODS } from '@/data/foods'
import { RECIPES, type RecipeWithWeight } from '@/data/recipes'
import { EXACT_UNITS, foodNutrients, foodUnits, getFood, gramsFor, matches, recipePerServing, recipeServingsFor, recipeServingWeight, recipeUnits, RECIPE_UNIT_G, unitGrams } from '@/engine/foods'
import { scaleNutrients } from '@/engine/nutrition'
import { adaptFor } from '@/engine/adapt'
import { useStore } from '@/store/AppStore'
import { Badge, Button, Input, Modal, Select, Tabs } from './ui'
import { cn } from '@/lib/utils'

const CUISINE_BG: Record<string, string> = {
  iranian: 'from-amber-200 via-orange-200 to-rose-200 dark:from-amber-900/60 dark:via-orange-900/50 dark:to-rose-900/50',
  mediterranean: 'from-sky-200 via-cyan-100 to-emerald-100 dark:from-sky-900/60 dark:via-cyan-900/40 dark:to-emerald-900/40',
  italian: 'from-rose-200 via-red-100 to-lime-100 dark:from-rose-900/60 dark:via-red-900/40 dark:to-lime-900/30',
  asian: 'from-red-200 via-amber-100 to-yellow-100 dark:from-red-900/50 dark:via-amber-900/40 dark:to-yellow-900/30',
  american: 'from-indigo-200 via-sky-100 to-slate-100 dark:from-indigo-900/50 dark:via-sky-900/40 dark:to-slate-800',
  mexican: 'from-lime-200 via-yellow-100 to-orange-200 dark:from-lime-900/50 dark:via-yellow-900/40 dark:to-orange-900/40',
  middle_eastern: 'from-yellow-200 via-amber-100 to-teal-100 dark:from-yellow-900/50 dark:via-amber-900/40 dark:to-teal-900/40',
}

/** Illustrated food image (generated locally – no external image hosting needed). */
export function RecipeImage({ recipe, className, size = 'md' }: { recipe: Pick<Recipe, 'emoji' | 'cuisine' | 'id'>; className?: string; size?: 'sm' | 'md' | 'lg' }) {
  const emo = size === 'lg' ? 'text-7xl' : size === 'sm' ? 'text-2xl' : 'text-5xl'
  return (
    <div className={cn('relative grid place-items-center overflow-hidden bg-gradient-to-br', CUISINE_BG[recipe.cuisine] ?? CUISINE_BG.american, className)} aria-hidden>
      <div className="absolute -end-6 -top-6 h-24 w-24 rounded-full bg-white/30 dark:bg-white/5" />
      <div className="absolute -bottom-8 -start-4 h-28 w-28 rounded-full bg-white/25 dark:bg-white/5" />
      <span className={cn('relative drop-shadow-sm', emo)}>{recipe.emoji}</span>
    </div>
  )
}

export function MacroChips({ n, className }: { n: Nutrients; className?: string }) {
  const { t, num } = useI18n()
  return (
    <div className={cn('flex flex-wrap gap-1.5 text-xs', className)}>
      <Badge tone="green">{num(n.kcal)} {t('unit.kcal')}</Badge>
      <Badge tone="violet">{t('macro.p')} {num(n.protein)}{t('unit.g_short')}</Badge>
      <Badge tone="amber">{t('macro.c')} {num(n.carbs)}{t('unit.g_short')}</Badge>
      <Badge tone="rose">{t('macro.f')} {num(n.fat)}{t('unit.g_short')}</Badge>
    </div>
  )
}

export const MACRO_COLORS = { protein: '#6366f1', carbs: '#f59e0b', fat: '#ec4899', fiber: '#84cc16', kcal: '#10b981' }

export function NutritionTable({ n, compact }: { n: Nutrients; compact?: boolean }) {
  const { t, num } = useI18n()
  const rows: [TKey, number, string, number?][] = [
    ['macro.calories', n.kcal, t('unit.kcal')],
    ['macro.protein', n.protein, t('unit.g_short'), 1],
    ['macro.carbs', n.carbs, t('unit.g_short'), 1],
    ['macro.fat', n.fat, t('unit.g_short'), 1],
    ['macro.fiber', n.fiber, t('unit.g_short'), 1],
  ]
  if (!compact) rows.push(['micro.sodium', n.sodium, 'mg'], ['micro.potassium', n.potassium, 'mg'], ['micro.calcium', n.calcium, 'mg'], ['micro.iron', n.iron, 'mg', 1])
  return (
    <dl className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
      {rows.map(([k, v, u, d]) => (
        <div key={k} className="flex justify-between py-1.5">
          <dt className="text-slate-600 dark:text-slate-400">{t(k)}</dt>
          <dd className="font-medium tabular-nums">
            {num(v, d ?? 0)} <span className="text-xs text-slate-500">{u}</span>
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function useUnitLabel() {
  const { t, num } = useI18n()
  return (u: UnitId, grams?: number) => {
    const name = t(`unit.${u}` as TKey)
    if (grams === undefined || EXACT_UNITS.includes(u)) return name
    return `${name} (≈${num(grams)} ${t('unit.g_short')})`
  }
}

// ───────────────────────── Food / recipe picker

export interface PickResult {
  adapt?: FitnessGoal | null
  foodId?: string
  recipeId?: string
  quantity: number
  unit: UnitId
  grams: number
  servings?: number
}

export function FoodPicker({ open, onClose, onPick, title, submitLabel, allowRecipes = true }: { open: boolean; onClose: () => void; onPick: (r: PickResult) => void; title?: ReactNode; submitLabel?: ReactNode; allowRecipes?: boolean }) {
  const { t, tr, num } = useI18n()
  const { data } = useStore()
  const unitLabel = useUnitLabel()
  const [tab, setTab] = useState<'foods' | 'recipes'>('foods')
  const [q, setQ] = useState('')
  const [sel, setSel] = useState<{ kind: 'food'; f: Food } | { kind: 'recipe'; r: RecipeWithWeight } | null>(null)
  const [qty, setQty] = useState(1)
  const [unit, setUnit] = useState<UnitId>('serving')
  const adapt = adaptFor(data.profile)

  const foods = useMemo(() => [...data.customFoods, ...FOODS].filter((f) => matches(q, f.name.en, f.name.fa)).slice(0, 60), [q, data.customFoods])
  const recipes = useMemo(() => RECIPES.filter((r) => matches(q, r.name.en, r.name.fa)).slice(0, 60), [q])
  // When the search only matches the other list, show that list instead of an empty one.
  const shown: 'foods' | 'recipes' = !allowRecipes
    ? 'foods'
    : q && tab === 'foods' && !foods.length && recipes.length
      ? 'recipes'
      : q && tab === 'recipes' && !recipes.length && foods.length
        ? 'foods'
        : tab
  const countLabel = (label: string, n: number) => (q ? `${label} (${num(n)})` : label)

  const choose = (s: NonNullable<typeof sel>) => {
    setSel(s)
    if (s.kind === 'food') {
      setUnit(s.f.defaultUnit)
      setQty(s.f.defaultUnit === 'g' ? s.f.servingG : 1)
    } else {
      setUnit('serving')
      setQty(1)
    }
  }

  const preview = useMemo(() => {
    if (!sel) return null
    if (sel.kind === 'food') {
      const g = gramsFor(sel.f, qty, unit)
      return { grams: g, n: foodNutrients(sel.f, g) }
    }
    const s = recipeServingsFor(sel.r, qty, unit, adapt)
    return { grams: Math.round(recipeServingWeight(sel.r, adapt) * s), servings: s, n: scaleNutrients(recipePerServing(sel.r, {}, adapt), s) }
  }, [sel, qty, unit, adapt])

  const reset = () => {
    setSel(null)
    setQ('')
  }
  const submit = () => {
    if (!sel || !preview || qty <= 0) return
    onPick(sel.kind === 'food' ? { foodId: sel.f.id, quantity: qty, unit, grams: Math.round(preview.grams * 10) / 10 } : { recipeId: sel.r.id, adapt, quantity: qty, unit, grams: preview.grams, servings: Math.round((preview.servings ?? 1) * 100) / 100 })
    reset()
  }

  return (
    <Modal
      open={open}
      onClose={() => { reset(); onClose() }}
      title={title ?? t('log.addFood')}
      footer={sel ? (
        <>
          <Button variant="ghost" onClick={() => setSel(null)}>{t('common.back')}</Button>
          <Button onClick={submit} disabled={qty <= 0}><Plus className="h-4 w-4" />{submitLabel ?? t('common.add')}</Button>
        </>
      ) : undefined}
    >
      {!sel ? (
        <div className="space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('log.searchPlaceholder')} className="ps-9" aria-label={t('common.search')} />
          </div>
          {allowRecipes && <Tabs value={shown} onChange={setTab} items={[{ value: 'foods', label: countLabel(t('foods.title'), foods.length) }, { value: 'recipes', label: countLabel(t('recipes.title'), recipes.length) }]} />}
          <ul className="max-h-[50vh] divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
            {shown === 'foods' &&
              foods.map((f) => (
                <li key={f.id}>
                  <button type="button" onClick={() => choose({ kind: 'food', f })} className="flex w-full items-center justify-between gap-3 px-1 py-2.5 text-start hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{tr(f.name)}</span>
                      <span className="text-xs text-slate-500">{num(f.per100.kcal)} {t('unit.kcal')} · {t('macro.p')} {num(f.per100.protein, 1)} {t('unit.g_short')} / 100 {t('unit.g_short')}</span>
                    </span>
                    {f.custom && <Badge>{t('foods.custom')}</Badge>}
                  </button>
                </li>
              ))}
            {shown === 'recipes' &&
              recipes.map((r) => {
                const per = recipePerServing(r, {}, adapt)
                return (
                  <li key={r.id}>
                    <button type="button" onClick={() => choose({ kind: 'recipe', r })} className="flex w-full items-center gap-3 px-1 py-2.5 text-start hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <RecipeImage recipe={r} size="sm" className="h-10 w-10 shrink-0 rounded-lg" />
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{tr(r.name)}</span>
                        <span className="text-xs text-slate-500">{num(per.kcal)} {t('unit.kcal')} · {t('macro.p')} {num(per.protein)} {t('unit.g_short')} / {t('unit.serving')}</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            {((shown === 'foods' && !foods.length) || (shown === 'recipes' && !recipes.length)) && <li className="py-6 text-center text-sm text-slate-500">{t('common.noResults')}</li>}
          </ul>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            {sel.kind === 'recipe' && <RecipeImage recipe={sel.r} size="sm" className="h-12 w-12 rounded-xl" />}
            <div>
              <div className="font-semibold">{tr(sel.kind === 'food' ? sel.f.name : sel.r.name)}</div>
              {sel.kind === 'food' && sel.f.servingLabel && <div className="text-xs text-slate-500">{tr(sel.f.servingLabel)}</div>}
              {sel.kind === 'recipe' && <div className="text-xs text-slate-500">{t('recipes.portion')}: {tr(sel.r.portion)}</div>}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1 text-sm">
              <span className="font-medium">{t('log.quantity')}</span>
              <Input type="number" inputMode="decimal" min={0} step="any" value={qty} onChange={(e) => setQty(Number(e.target.value))} aria-invalid={qty <= 0} />
            </label>
            <label className="space-y-1 text-sm">
              <span className="font-medium">{t('log.unit')}</span>
              <Select value={unit} onChange={(e) => setUnit(e.target.value as UnitId)}>
                {(sel.kind === 'food' ? foodUnits(sel.f) : recipeUnits()).map((u) => (
                  <option key={u} value={u}>
                    {unitLabel(u, sel.kind === 'food' ? unitGrams(sel.f, u) : u === 'serving' ? recipeServingWeight(sel.r, adapt) : RECIPE_UNIT_G[u])}
                  </option>
                ))}
              </Select>
            </label>
          </div>
          {!EXACT_UNITS.includes(unit) && (
            <p className="flex items-start gap-1.5 text-xs text-amber-700 dark:text-amber-300">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {t('units.approxNote')}
            </p>
          )}
          {preview && (
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
              <div className="mb-2 text-xs text-slate-500">≈ {num(preview.grams)} {t('unit.g_short')}{preview.servings !== undefined && ` · ${num(preview.servings, 2)} ${t('unit.serving')}`}</div>
              <MacroChips n={preview.n} />
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}

export function foodName(id: string, tr: (b: { en: string; fa: string } | undefined) => string) {
  return tr(getFood(id)?.name) || id
}
