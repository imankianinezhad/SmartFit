import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, Check, ChevronDown, Clock, Dumbbell, Search, Sparkles, Target, X } from 'lucide-react'
import type { Bi, MealType } from '@/types'
import { useI18n } from '@/i18n/I18nProvider'
import type { TKey } from '@/i18n/en'
import { useProfile } from '@/store/AppStore'
import { FOODS } from '@/data/foods'
import { getFood, matches } from '@/engine/foods'
import { recommendRecipes } from '@/engine/planner'
import { adaptFor } from '@/engine/adapt'
import { Badge, Button, Card, CardBody, Chip, Input, Notice } from '@/components/ui'
import { RecipeCard } from './Recipes'
import { cn } from '@/lib/utils'

interface Ingredient { key: string; emoji: string; name: Bi; ids: string[] }
type GroupKey = 'protein' | 'dairy' | 'veg' | 'grains' | 'other'

const b = (en: string, fa: string): Bi => ({ en, fa })

/** Everyday ingredients grouped the way people think about their fridge. One chip can stand for several foods. */
export const COOK_GROUPS: { key: GroupKey; top: number; items: Ingredient[] }[] = [
  { key: 'protein', top: 6, items: [
    { key: 'chicken', emoji: '🍗', name: b('Chicken', 'مرغ'), ids: ['chicken_breast', 'chicken_thigh'] },
    { key: 'eggs', emoji: '🥚', name: b('Eggs', 'تخم‌مرغ'), ids: ['egg', 'egg_whites'] },
    { key: 'beef', emoji: '🥩', name: b('Beef', 'گوشت گاو'), ids: ['ground_beef', 'beef_stew'] },
    { key: 'lamb', emoji: '🍖', name: b('Lamb', 'گوشت گوسفند'), ids: ['lamb'] },
    { key: 'turkey', emoji: '🦃', name: b('Ground turkey', 'بوقلمون چرخ‌کرده'), ids: ['ground_turkey'] },
    { key: 'fish', emoji: '🐟', name: b('Fish / salmon', 'ماهی / سالمون'), ids: ['salmon', 'white_fish'] },
    { key: 'tuna', emoji: '🥫', name: b('Canned tuna', 'تن ماهی'), ids: ['tuna_canned'] },
    { key: 'shrimp', emoji: '🍤', name: b('Shrimp', 'میگو'), ids: ['shrimp'] },
    { key: 'tofu', emoji: '🌱', name: b('Tofu / edamame', 'توفو / ادامامه'), ids: ['tofu', 'edamame'] },
    { key: 'beans', emoji: '🫘', name: b('Lentils & beans', 'عدس و حبوبات'), ids: ['lentils', 'chickpeas', 'kidney_beans', 'black_beans', 'split_peas', 'fava_beans', 'lima_beans'] },
  ] },
  { key: 'dairy', top: 3, items: [
    { key: 'yogurt', emoji: '🥛', name: b('Yogurt', 'ماست'), ids: ['greek_yogurt', 'yogurt'] },
    { key: 'milk', emoji: '🍼', name: b('Milk', 'شیر'), ids: ['milk', 'skim_milk', 'soy_milk'] },
    { key: 'cheese', emoji: '🧀', name: b('Cheese', 'پنیر'), ids: ['feta', 'mozzarella', 'cheddar', 'parmesan'] },
    { key: 'cottage', emoji: '🥣', name: b('Cottage cheese', 'پنیر کاتیج'), ids: ['cottage_cheese'] },
    { key: 'kashk', emoji: '🫙', name: b('Kashk', 'کشک'), ids: ['kashk'] },
    { key: 'whey', emoji: '💪', name: b('Protein powder', 'پودر پروتئین'), ids: ['whey_isolate', 'whey_concentrate'] },
  ] },
  { key: 'veg', top: 6, items: [
    { key: 'onion', emoji: '🧅', name: b('Onion', 'پیاز'), ids: ['onion', 'green_onion'] },
    { key: 'tomato', emoji: '🍅', name: b('Tomato', 'گوجه'), ids: ['tomato', 'canned_tomatoes', 'passata'] },
    { key: 'potato', emoji: '🥔', name: b('Potato', 'سیب‌زمینی'), ids: ['potato', 'sweet_potato'] },
    { key: 'spinach', emoji: '🥬', name: b('Spinach', 'اسفناج'), ids: ['spinach'] },
    { key: 'herbs', emoji: '🌿', name: b('Fresh herbs', 'سبزی تازه'), ids: ['herbs', 'dill', 'fenugreek_dried'] },
    { key: 'eggplant', emoji: '🍆', name: b('Eggplant', 'بادمجان'), ids: ['eggplant'] },
    { key: 'pepper', emoji: '🫑', name: b('Bell pepper', 'فلفل دلمه‌ای'), ids: ['bell_pepper'] },
    { key: 'cucumber', emoji: '🥒', name: b('Cucumber', 'خیار'), ids: ['cucumber'] },
    { key: 'lettuce', emoji: '🥗', name: b('Lettuce / cabbage', 'کاهو / کلم'), ids: ['lettuce', 'cabbage'] },
    { key: 'mushroom', emoji: '🍄', name: b('Mushroom', 'قارچ'), ids: ['mushroom'] },
    { key: 'broccoli', emoji: '🥦', name: b('Broccoli', 'بروکلی'), ids: ['broccoli'] },
    { key: 'zucchini', emoji: '🥒', name: b('Zucchini', 'کدو سبز'), ids: ['zucchini'] },
    { key: 'carrot', emoji: '🥕', name: b('Carrot', 'هویج'), ids: ['carrot'] },
    { key: 'frozen', emoji: '❄️', name: b('Frozen veg / peas', 'سبزیجات منجمد / نخود فرنگی'), ids: ['frozen_veg', 'peas', 'corn', 'green_beans'] },
  ] },
  { key: 'grains', top: 3, items: [
    { key: 'rice', emoji: '🍚', name: b('Rice', 'برنج'), ids: ['basmati_raw', 'rice_cooked', 'brown_rice_cooked'] },
    { key: 'bread', emoji: '🍞', name: b('Bread / wraps', 'نان / لواش'), ids: ['ww_bread', 'flatbread', 'pita_ww', 'tortilla_ww'] },
    { key: 'pasta', emoji: '🍝', name: b('Pasta / noodles', 'ماکارونی / رشته'), ids: ['ww_pasta', 'linguine'] },
    { key: 'oats', emoji: '🌾', name: b('Oats', 'جو دوسر'), ids: ['oats'] },
    { key: 'grains', emoji: '🥙', name: b('Quinoa / bulgur', 'کینوا / بلغور'), ids: ['quinoa', 'bulgur'] },
  ] },
  { key: 'other', top: 3, items: [
    { key: 'banana', emoji: '🍌', name: b('Banana', 'موز'), ids: ['banana'] },
    { key: 'berries', emoji: '🫐', name: b('Berries', 'توت'), ids: ['berries'] },
    { key: 'apple', emoji: '🍎', name: b('Apple', 'سیب'), ids: ['apple'] },
    { key: 'dates', emoji: '🌴', name: b('Dates', 'خرما'), ids: ['dates'] },
    { key: 'nuts', emoji: '🥜', name: b('Nuts / peanut butter', 'مغزها / کره بادام‌زمینی'), ids: ['walnuts', 'almonds', 'peanut_butter'] },
    { key: 'avocado', emoji: '🥑', name: b('Avocado', 'آووکادو'), ids: ['avocado'] },
    { key: 'salsa', emoji: '🌶️', name: b('Salsa', 'سالسا'), ids: ['salsa'] },
    { key: 'tahini', emoji: '🥄', name: b('Tahini / hummus', 'ارده / حمص'), ids: ['tahini', 'hummus'] },
  ] },
]
const ALL_ITEMS = COOK_GROUPS.flatMap((g) => g.items)
const STORE_KEY = 'smartfit:have'
const MEALS: (MealType | 'any')[] = ['any', 'breakfast', 'lunch', 'dinner', 'snack']

interface Saved { chips: string[]; extra: string[] }
function load(): Saved {
  try {
    const v = JSON.parse(localStorage.getItem(STORE_KEY) ?? '')
    if (Array.isArray(v?.chips) && Array.isArray(v?.extra)) return { chips: v.chips.filter((x: unknown) => typeof x === 'string'), extra: v.extra.filter((x: unknown) => typeof x === 'string') }
  } catch { /* first visit */ }
  return { chips: [], extra: [] }
}

export default function SimpleCookPage() {
  const { t, tr, num, lang } = useI18n()
  const profile = useProfile()
  const [sel, setSel] = useState<Saved>(load)
  const [q, setQ] = useState('')
  const [quick, setQuick] = useState(false)
  const [highP, setHighP] = useState(false)
  const [meal, setMeal] = useState<MealType | 'any'>('any')
  const [limit, setLimit] = useState(12)
  const [all, setAll] = useState(false)
  const resultsRef = useRef<HTMLDivElement>(null)
  const [resultsInView, setResultsInView] = useState(false)
  useEffect(() => {
    const el = resultsRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => setResultsInView(e.isIntersecting || e.boundingClientRect.top < 0))
    io.observe(el)
    return () => io.disconnect()
  }, [])
  const adapt = adaptFor(profile)

  useEffect(() => { localStorage.setItem(STORE_KEY, JSON.stringify(sel)) }, [sel])
  useEffect(() => { setLimit(12) }, [sel, quick, highP, meal])

  const have = useMemo(() => [...new Set([...ALL_ITEMS.filter((i) => sel.chips.includes(i.key)).flatMap((i) => i.ids), ...sel.extra])], [sel])
  const count = sel.chips.length + sel.extra.length
  const toggleChip = (k: string) => setSel((s) => ({ ...s, chips: s.chips.includes(k) ? s.chips.filter((x) => x !== k) : [...s.chips, k] }))
  const searchHits = q.trim()
    ? FOODS.filter((f) => f.category !== 'supplements' && !have.includes(f.id) && matches(q, f.name.en, f.name.fa)).slice(0, 10)
    : []

  const results = useMemo(() => {
    const idle = have.length === 0
    const list = recommendRecipes({
      have, avoid: [], goal: profile.goal, adapt, mealType: meal,
      maxMinutes: quick || idle ? 20 : undefined,
      minProtein: highP || idle ? 25 : undefined,
      profile,
    })
    return idle ? list : list.filter((r) => r.matched.length > 0).sort((a, b) => b.matched.length - a.matched.length || b.score - a.score)
  }, [have, profile, adapt, meal, quick, highP])

  return (
    <div className="space-y-5">
      <div className="rounded-3xl bg-gradient-to-br from-brand-500 to-teal-600 p-5 text-white shadow-lg shadow-brand-600/20 sm:p-7">
        <h1 className="text-2xl font-bold sm:text-3xl">{t('cook.title')}</h1>
        <p className="mt-1 max-w-2xl text-brand-50">{t('cook.subtitle')}</p>
      </div>

      <Card>
        <CardBody className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">{t('cook.step1')}</h2>
            {count > 0 && (
              <div className="flex items-center gap-2">
                <Badge tone="green">{t('cook.selected', { n: num(count) })}</Badge>
                <Button variant="ghost" size="sm" onClick={() => setSel({ chips: [], extra: [] })} data-testid="cook-clear"><X className="h-4 w-4" />{t('cook.clear')}</Button>
              </div>
            )}
          </div>
          {COOK_GROUPS.map((g) => (
            <div key={g.key}>
              <div className="mb-2 text-sm font-medium text-slate-500">{t(`cook.group.${g.key}` as TKey)}</div>
              <div className="flex flex-wrap gap-2">
                {g.items.filter((it, i) => all || i < g.top || sel.chips.includes(it.key)).map((it) => {
                  const on = sel.chips.includes(it.key)
                  return (
                    <button
                      key={it.key}
                      type="button"
                      aria-pressed={on}
                      data-testid={`ing-${it.key}`}
                      onClick={() => toggleChip(it.key)}
                      className={cn('inline-flex items-center gap-1.5 rounded-2xl border px-3 py-2 text-sm font-medium transition active:scale-95', on ? 'border-brand-500 bg-brand-600 text-white shadow-sm' : 'border-slate-200 bg-white hover:border-brand-300 hover:bg-brand-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800')}
                    >
                      <span className="text-lg leading-none" aria-hidden>{it.emoji}</span>
                      {tr(it.name)}
                      {on && <Check className="h-4 w-4" />}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
          <Button variant="ghost" size="sm" onClick={() => setAll(!all)} aria-expanded={all} data-testid="cook-more">
            <ChevronDown className={cn('h-4 w-4 transition', all && 'rotate-180')} />{all ? t('cook.lessIng') : t('cook.moreIng')}
          </Button>
          <div>
            <div className="relative">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('cook.search')} className="ps-9" aria-label={t('cook.search')} data-testid="cook-search" />
            </div>
            {searchHits.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {searchHits.map((f) => <Chip key={f.id} onClick={() => { setSel((s) => ({ ...s, extra: [...s.extra, f.id] })); setQ('') }}>+ {tr(f.name)}</Chip>)}
              </div>
            )}
            {sel.extra.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {sel.extra.map((id) => (
                  <Badge key={id} tone="green" className="py-1">
                    {tr(getFood(id)?.name)}
                    <button type="button" onClick={() => setSel((s) => ({ ...s, extra: s.extra.filter((x) => x !== id) }))} aria-label={t('common.remove')}><X className="h-3 w-3" /></button>
                  </Badge>
                ))}
              </div>
            )}
            {q.trim() && !searchHits.length && <p className="mt-2 text-sm text-slate-500">{t('common.noResults')}</p>}
          </div>
        </CardBody>
      </Card>

      <div className="scroll-mt-20 space-y-3" ref={resultsRef}>
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold">{have.length ? t('cook.results', { n: num(results.length) }) : <span className="inline-flex items-center gap-2"><Sparkles className="h-5 w-5 text-brand-600" />{t('cook.ideasTitle')}</span>}</h2>
            {!have.length && <p className="text-sm text-slate-500">{t('cook.ideasSub')}</p>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {have.length > 0 && (
            <>
              <Chip active={quick} onClick={() => setQuick(!quick)}><span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{t('cook.quick')}</span></Chip>
              <Chip active={highP} onClick={() => setHighP(!highP)}><span className="inline-flex items-center gap-1"><Dumbbell className="h-3.5 w-3.5" />{t('cook.highProtein')}</span></Chip>
              <span className="mx-1 hidden w-px self-stretch bg-slate-200 sm:block dark:bg-slate-700" />
            </>
          )}
          {MEALS.map((m) => <Chip key={m} active={meal === m} onClick={() => setMeal(m)}>{t(`mealType.${m}` as TKey)}</Chip>)}
        </div>
        {adapt && <Notice tone="green" icon={<Target className="h-4 w-4" />}>{t('cook.goalNote', { goal: t(`goal.${adapt}` as TKey) })}</Notice>}
        {results.length === 0 && <Notice tone="amber">{t('cook.none')}</Notice>}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="cook-results">
          {results.slice(0, limit).map((r) => {
            const total = r.matched.length + r.missing.length
            return (
              <RecipeCard key={r.recipe.id} r={r.recipe} adapt={adapt} extra={have.length > 0 && (
                <div className="mt-3 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span>{r.missing.length === 0 ? <span className="text-brand-700 dark:text-brand-300">✓ {t('cook.haveAll')}</span> : t('cook.have', { a: num(r.matched.length), b: num(total) })}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full rounded-full bg-brand-500" style={{ width: `${r.coverage * 100}%` }} /></div>
                  {r.missing.length > 0 && <div className="text-xs text-slate-500">{t('cook.need')}: {r.missing.slice(0, 4).map((id) => tr(getFood(id)?.name)).join(lang === 'fa' ? '، ' : ', ')}{r.missing.length > 4 ? '…' : ''}</div>}
                </div>
              )} />
            )
          })}
        </div>
        {results.length > limit && <div className="text-center"><Button variant="outline" onClick={() => setLimit(limit + 12)}>{t('cook.showMore')}</Button></div>}
      </div>
      {have.length > 0 && !resultsInView && (
        <div className="pointer-events-none fixed inset-x-0 bottom-20 z-20 flex justify-center lg:hidden">
          <Button size="lg" className="pointer-events-auto rounded-full shadow-xl" onClick={() => resultsRef.current?.scrollIntoView({ behavior: 'smooth' })} data-testid="see-recipes">
            <ArrowDown className="h-5 w-5" />{t('cook.seeRecipes', { n: num(results.length) })}
          </Button>
        </div>
      )}
    </div>
  )
}
