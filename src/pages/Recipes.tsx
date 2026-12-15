import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, Heart, Clock, Sparkles, X, Wand2, ChefHat, Target } from 'lucide-react'
import type { Cuisine, FitnessGoal, MealType } from '@/types'
import { useI18n } from '@/i18n/I18nProvider'
import type { TKey } from '@/i18n/en'
import { useProfile, useStore } from '@/store/AppStore'
import { RECIPES, type RecipeWithWeight } from '@/data/recipes'
import { FOODS } from '@/data/foods'
import { getFood, matches, recipeAllowed, recipePerServing } from '@/engine/foods'
import { goalFit, recommendRecipes } from '@/engine/planner'
import { adaptFor } from '@/engine/adapt'
import { Badge, Button, Card, CardBody, CardHeader, Chip, Field, Input, Notice, PageHeader, Select, Switch, Tabs } from '@/components/ui'
import { MacroChips, RecipeImage } from '@/components/nutrition'
import { GOALS } from './Profile'
import { useUiMode } from '@/hooks/useUiMode'

const CUISINES: (Cuisine | 'all')[] = ['all', 'iranian', 'mediterranean', 'italian', 'asian', 'american', 'mexican', 'middle_eastern']
const MEALS: (MealType | 'any')[] = ['any', 'breakfast', 'lunch', 'dinner', 'snack']
type SortKey = 'goal' | 'kcal' | 'protein' | 'carbs' | 'fat' | 'default'
const SORTS: SortKey[] = ['goal', 'kcal', 'protein', 'carbs', 'fat', 'default']

export function RecipeCard({ r, extra, adapt }: { r: RecipeWithWeight; extra?: React.ReactNode; adapt?: FitnessGoal | null }) {
  const { t, tr, num, lang } = useI18n()
  const { data, update } = useStore()
  const fav = data.favorites.includes(r.id)
  const per = recipePerServing(r, {}, adapt)
  return (
    <Card className="group overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg">
      <Link to={`/recipes/${r.id}`} className="block" data-testid="recipe-card">
        <div className="relative">
          <RecipeImage recipe={r} className="h-36 w-full" />
          <div className="absolute start-2 top-2 flex gap-1">
            <Badge className="bg-white/90 text-slate-700 dark:bg-slate-900/80 dark:text-slate-200">{t(`cuisine.${r.cuisine}` as TKey)}</Badge>
            {r.tags?.includes('high_protein') && <Badge tone="violet" className="bg-white/90 dark:bg-slate-900/80">{t('tag.high_protein')}</Badge>}
          </div>
          {adapt && <Badge tone="green" className="absolute bottom-2 start-2 bg-white/90 dark:bg-slate-900/80">{t('adapt.badge', { goal: t(`goal.${adapt}` as TKey) })}</Badge>}
        </div>
        <div className="p-4">
          <div className="font-semibold leading-snug">{tr(r.name)}</div>
          <div className={`text-xs text-slate-500 ${lang === 'en' ? 'font-fa' : ''}`} dir={lang === 'en' ? 'rtl' : 'ltr'}>{lang === 'en' ? r.name.fa : r.name.en}</div>
          <div className="mt-2 flex items-center gap-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{num(r.prepMin + r.cookMin)} {t('unit.min')}</span>
            <span>{t(`difficulty.${r.difficulty}` as TKey)}</span>
          </div>
          <MacroChips n={per} className="mt-2" />
          {extra}
        </div>
      </Link>
      <div className="flex justify-end px-3 pb-3">
        <Button variant="ghost" size="sm" aria-pressed={fav} aria-label={t('recipes.favorite')} onClick={() => update(['favorites'], (d) => ({ ...d, favorites: fav ? d.favorites.filter((x) => x !== r.id) : [...d.favorites, r.id] }))}>
          <Heart className={`h-4 w-4 ${fav ? 'fill-rose-500 text-rose-500' : ''}`} />
          {fav ? t('recipes.saved') : t('recipes.save')}
        </Button>
      </div>
    </Card>
  )
}

function IngredientPicker({ value, onChange, label, tone }: { value: string[]; onChange: (v: string[]) => void; label: string; tone: 'green' | 'rose' }) {
  const { t, tr } = useI18n()
  const [q, setQ] = useState('')
  const options = FOODS.filter((f) => f.category !== 'supplements' && !value.includes(f.id) && matches(q, f.name.en, f.name.fa)).slice(0, q ? 12 : 0)
  return (
    <div>
      <div className="mb-1.5 text-sm font-medium">{label}</div>
      <div className="flex min-h-10 flex-wrap gap-1.5 rounded-xl border border-slate-200 p-2 dark:border-slate-700">
        {value.map((id) => (
          <Badge key={id} tone={tone} className="py-1">
            {tr(getFood(id)?.name)}
            <button type="button" onClick={() => onChange(value.filter((x) => x !== id))} aria-label={t('common.remove')}><X className="h-3 w-3" /></button>
          </Badge>
        ))}
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('rec.typeIngredient')} className="min-w-32 flex-1 bg-transparent px-1 text-sm outline-none" aria-label={label} />
      </div>
      {options.length > 0 && (
        <div className="mt-1 flex flex-wrap gap-1.5">
          {options.map((f) => <Chip key={f.id} onClick={() => { onChange([...value, f.id]); setQ('') }}>+ {tr(f.name)}</Chip>)}
        </div>
      )}
    </div>
  )
}

const QUICK_HAVE = ['chicken_breast', 'egg', 'basmati_raw', 'rice_cooked', 'onion', 'tomato', 'greek_yogurt', 'lentils', 'chickpeas', 'potato', 'herbs', 'ground_beef', 'tofu', 'oats', 'banana']

function Recommender() {
  const { t, tr, num } = useI18n()
  const profile = useProfile()
  const [have, setHave] = useState<string[]>(['chicken_breast', 'onion', 'tomato', 'basmati_raw'])
  const [avoid, setAvoid] = useState<string[]>([])
  const [goal, setGoal] = useState<FitnessGoal>(profile.goal)
  const [maxKcal, setMaxKcal] = useState<number | ''>('')
  const [minProtein, setMinProtein] = useState<number | ''>('')
  const [maxMin, setMaxMin] = useState<number | ''>('')
  const [meal, setMeal] = useState<MealType | 'any'>('any')
  const [useProfileRules, setUseProfileRules] = useState(true)
  const adapt = profile.adaptRecipes === false ? null : adaptFor({ goal, adaptRecipes: true })
  const results = useMemo(() => recommendRecipes({
    have, avoid, goal, adapt, maxKcal: maxKcal || undefined, minProtein: minProtein || undefined, maxMinutes: maxMin || undefined, mealType: meal,
    profile: useProfileRules ? profile : { diet: [], allergies: [], intolerances: [], equipment: [] },
  }), [have, avoid, goal, adapt, maxKcal, minProtein, maxMin, meal, profile, useProfileRules])
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Card className="h-fit lg:sticky lg:top-20">
        <CardHeader icon={<Wand2 className="h-5 w-5" />} title={t('rec.title')} subtitle={t('rec.subtitle')} />
        <CardBody className="space-y-4">
          <IngredientPicker value={have} onChange={setHave} label={t('rec.have')} tone="green" />
          <div className="flex flex-wrap gap-1.5">
            {QUICK_HAVE.filter((id) => !have.includes(id)).slice(0, 8).map((id) => <Chip key={id} onClick={() => setHave([...have, id])} className="text-xs">+ {tr(getFood(id)?.name)}</Chip>)}
          </div>
          <IngredientPicker value={avoid} onChange={setAvoid} label={t('rec.avoid')} tone="rose" />
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('profile.goal')} htmlFor="rec-goal" className="col-span-2">
              <Select id="rec-goal" value={goal} onChange={(e) => setGoal(e.target.value as FitnessGoal)}>{GOALS.map((g) => <option key={g} value={g}>{t(`goal.${g}` as TKey)}</option>)}</Select>
            </Field>
            <Field label={t('rec.maxKcal')} htmlFor="rec-kcal"><Input id="rec-kcal" type="number" value={maxKcal} onChange={(e) => setMaxKcal(e.target.value ? Number(e.target.value) : '')} placeholder="600" /></Field>
            <Field label={t('rec.minProtein')} htmlFor="rec-p"><Input id="rec-p" type="number" value={minProtein} onChange={(e) => setMinProtein(e.target.value ? Number(e.target.value) : '')} placeholder="30" /></Field>
            <Field label={t('rec.maxTime')} htmlFor="rec-time"><Input id="rec-time" type="number" value={maxMin} onChange={(e) => setMaxMin(e.target.value ? Number(e.target.value) : '')} placeholder="45" /></Field>
            <Field label={t('rec.mealType')} htmlFor="rec-meal">
              <Select id="rec-meal" value={meal} onChange={(e) => setMeal(e.target.value as MealType | 'any')}>{MEALS.map((m) => <option key={m} value={m}>{t(`mealType.${m}` as TKey)}</option>)}</Select>
            </Field>
          </div>
          <Switch checked={useProfileRules} onChange={setUseProfileRules} label={t('rec.useProfile')} />
        </CardBody>
      </Card>
      <div className="space-y-3 lg:col-span-2">
        <div className="text-sm text-slate-500">{t('rec.results', { n: num(results.length) })}</div>
        {results.length === 0 && <Notice tone="amber">{t('rec.none')}</Notice>}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {results.slice(0, 24).map((r) => (
            <RecipeCard key={r.recipe.id} r={r.recipe} adapt={adapt} extra={have.length > 0 && (
              <div className="mt-3 space-y-1">
                <div className="flex items-center justify-between text-xs"><span>{t('rec.match')}</span><b>{num(r.coverage * 100)}%</b></div>
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full bg-brand-500" style={{ width: `${r.coverage * 100}%` }} /></div>
                {r.missing.length > 0 && <div className="text-xs text-slate-500">{t('rec.missing')}: {r.missing.slice(0, 4).map((id) => tr(getFood(id)?.name)).join('، ')}{r.missing.length > 4 ? '…' : ''}</div>}
              </div>
            )} />
          ))}
        </div>
      </div>
    </div>
  )
}

export default function RecipesPage({ favoritesOnly }: { favoritesOnly?: boolean }) {
  const { t, num } = useI18n()
  const { data } = useStore()
  const profile = useProfile()
  const [mode] = useUiMode()
  const simple = mode === 'simple'
  const [tabState, setTab] = useState<'browse' | 'smart' | 'favorites'>('browse')
  const tab = favoritesOnly ? 'favorites' : simple && tabState === 'smart' ? 'browse' : tabState
  const [quickHP, setQuickHP] = useState(false)
  const [q, setQ] = useState('')
  const [cuisine, setCuisine] = useState<Cuisine | 'all'>('all')
  const [meal, setMeal] = useState<MealType | 'any'>('any')
  const [onlyFit, setOnlyFit] = useState(true)
  const [sort, setSort] = useState<SortKey>('goal')
  const adapt = adaptFor(profile)
  const list = useMemo(() => {
    const filtered = RECIPES.filter((r) =>
      (cuisine === 'all' || r.cuisine === cuisine) &&
      (meal === 'any' || r.mealTypes.includes(meal)) &&
      (!onlyFit || recipeAllowed(r, profile)) &&
      (tab !== 'favorites' || data.favorites.includes(r.id)) &&
      (!quickHP || (!!r.tags?.includes('high_protein') && r.prepMin + r.cookMin <= 20)) &&
      matches(q, r.name.en, r.name.fa, r.description.en, r.description.fa),
    )
    if (sort === 'default') return filtered
    const withPer = filtered.map((r) => ({ r, per: recipePerServing(r, {}, adapt) }))
    const key = (x: (typeof withPer)[number]) =>
      sort === 'goal' ? -goalFit(x.per, profile.goal) : sort === 'kcal' ? x.per.kcal : sort === 'protein' ? -x.per.protein : sort === 'carbs' ? x.per.carbs : x.per.fat
    return withPer.sort((a, b) => key(a) - key(b)).map((x) => x.r)
  }, [cuisine, meal, onlyFit, profile, tab, data.favorites, q, sort, adapt, quickHP])
  if (simple || favoritesOnly) {
    return (
      <div className="space-y-4">
        <PageHeader title={favoritesOnly ? t('nav.favorites') : t('recipes.title')} subtitle={favoritesOnly ? undefined : t('recipes.subtitle', { n: num(RECIPES.length) })} />
        <div className="relative">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('recipes.search')} className="h-12 ps-9 text-base" aria-label={t('common.search')} />
        </div>
        <div className="flex flex-wrap gap-2">
          <Chip active={quickHP} onClick={() => setQuickHP(!quickHP)}><span className="inline-flex items-center gap-1"><Sparkles className="h-3.5 w-3.5" />{t('recipes.quickHP')}</span></Chip>
          {MEALS.map((m) => <Chip key={m} active={meal === m} onClick={() => setMeal(m)}>{m === 'any' ? t('recipes.all') : t(`mealType.${m}` as TKey)}</Chip>)}
        </div>
        {adapt && !favoritesOnly && <Notice tone="green" icon={<Target className="h-4 w-4" />}>{t('cook.goalNote', { goal: t(`goal.${adapt}` as TKey) })}</Notice>}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{list.map((r) => <RecipeCard key={r.id} r={r} adapt={adapt} />)}</div>
        {!list.length && <p className="py-10 text-center text-slate-500">{tab === 'favorites' && !q && !quickHP && meal === 'any' ? t('recipes.noFavorites') : t('common.noResults')}</p>}
      </div>
    )
  }
  return (
    <div className="space-y-4">
      <PageHeader title={t('recipes.title')} subtitle={t('recipes.subtitle', { n: num(RECIPES.length) })} />
      <Tabs value={tab} onChange={setTab} items={[{ value: 'browse', label: <span className="inline-flex items-center gap-1.5"><ChefHat className="h-4 w-4" />{t('recipes.browse')}</span> }, { value: 'smart', label: <span className="inline-flex items-center gap-1.5"><Sparkles className="h-4 w-4" />{t('recipes.smart')}</span> }, { value: 'favorites', label: <span className="inline-flex items-center gap-1.5"><Heart className="h-4 w-4" />{t('recipes.favorites')} ({num(data.favorites.length)})</span> }]} />
      {tab === 'smart' ? (
        <Recommender />
      ) : (
        <>
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('recipes.search')} className="ps-9" aria-label={t('common.search')} />
            </div>
            <Select value={meal} onChange={(e) => setMeal(e.target.value as MealType | 'any')} className="md:w-44" aria-label={t('rec.mealType')}>{MEALS.map((m) => <option key={m} value={m}>{t(`mealType.${m}` as TKey)}</option>)}</Select>
            <Select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className="md:w-52" aria-label={t('sort.label')}>{SORTS.map((k) => <option key={k} value={k}>{t(`sort.${k}` as TKey)}</option>)}</Select>
            <Switch checked={onlyFit} onChange={setOnlyFit} label={t('recipes.onlyFit')} />
          </div>
          {adapt && <Notice tone="green" icon={<Target className="h-4 w-4" />}>{t('adapt.listNote', { goal: t(`goal.${adapt}` as TKey) })}</Notice>}
          <div className="flex flex-wrap gap-2">{CUISINES.map((c) => <Chip key={c} active={cuisine === c} onClick={() => setCuisine(c)}>{t(`cuisine.${c}` as TKey)}</Chip>)}</div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{list.map((r) => <RecipeCard key={r.id} r={r} adapt={adapt} />)}</div>
          {!list.length && <p className="py-10 text-center text-slate-500">{tab === 'favorites' ? t('recipes.noFavorites') : t('common.noResults')}</p>}
        </>
      )}
    </div>
  )
}
