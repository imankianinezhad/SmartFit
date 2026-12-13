import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { RefreshCw, Shuffle, Trash2, Plus, Save, CalendarRange, Dumbbell, Moon, ChevronDown, ChevronUp, ListChecks, Star, ArrowLeft, Pencil, Scale, Sparkles, Info } from 'lucide-react'
import type { DayPlan, MealPlan, MealSlot, PlanItem, Profile } from '@/types'
import { useI18n } from '@/i18n/I18nProvider'
import type { TKey } from '@/i18n/en'
import { useProfile, useStore, useTargets } from '@/store/AppStore'
import { Badge, Button, Card, CardBody, CardHeader, EmptyState, Field, Input, Modal, Notice, PageHeader, ProgressBar, Tabs } from '@/components/ui'
import { FoodPicker, MacroChips, RecipeImage } from '@/components/nutrition'
import { generateDay, generatePlan, isTrainingDay, itemNutrients, mealNutrients, dayNutrients, mulberry32, regenerateDay, replaceMeal, SLOT_ORDER, balanceDay, goalFit } from '@/engine/planner'
import { getFood, getRecipe, effectiveIngredients, recipeAllowed, recipePerServing } from '@/engine/foods'
import { adaptFor } from '@/engine/adapt'
import { RECIPES } from '@/data/recipes'
import { entryNutrients } from '@/engine/micronutrients'
import { sumNutrients } from '@/engine/nutrition'
import { today } from '@/lib/utils'
import { useToast } from '@/components/Toast'
import { ExportBar } from '@/components/Export'
import { DayPlanReport, PlanReport } from '@/components/Reports'
import { useReportCtx } from '@/components/useReportCtx'
import GroceryList from './Grocery'
import { WarningsList } from '@/components/WarningsList'

function ItemRow({ item, onAmount, onRemove }: { item: PlanItem; onAmount: (v: number) => void; onRemove: () => void }) {
  const { t, tr, num } = useI18n()
  const [open, setOpen] = useState(false)
  const n = itemNutrients(item)
  const r = item.kind === 'recipe' ? getRecipe(item.refId) : undefined
  const f = item.kind === 'food' ? getFood(item.refId) : undefined
  return (
    <li className="py-2.5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          {r ? <RecipeImage recipe={r} size="sm" className="h-11 w-11 shrink-0 rounded-lg" /> : <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-slate-100 dark:bg-slate-800">🥄</div>}
          <div className="min-w-0">
            {r ? <Link to={`/recipes/${r.id}`} className="block truncate font-medium hover:text-brand-600">{tr(r.name)}</Link> : <div className="truncate font-medium">{tr(f?.name)}</div>}
            {r && item.adapt && <Badge tone="green" className="mt-0.5">{t('adapt.badge', { goal: t(`goal.${item.adapt}` as TKey) })}</Badge>}
            <div className="text-xs text-slate-500">{num(n.kcal)} {t('unit.kcal')} · {t('macro.p')} {num(n.protein)} · {t('macro.c')} {num(n.carbs)} · {t('macro.f')} {num(n.fat)} {r && `· ${tr(r.portion)}`}</div>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <Input type="number" min={0} step={item.kind === 'recipe' ? 0.25 : 5} value={item.amount} onChange={(e) => onAmount(Math.max(0, Number(e.target.value)))} className="h-8 w-20" aria-label={t('log.quantity')} />
          <span className="w-14 text-xs text-slate-500">{item.kind === 'recipe' ? t('unit.serving') : t('unit.g_short')}</span>
          {r && <Button variant="ghost" size="icon" onClick={() => setOpen(!open)} aria-label={t('plan.instructions')}>{open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}</Button>}
          <Button variant="ghost" size="icon" onClick={onRemove} aria-label={t('common.remove')}><Trash2 className="h-4 w-4 text-rose-500" /></Button>
        </div>
      </div>
      {open && r && (
        <div className="mt-2 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/50">
          <div className="mb-1 font-medium">{t('recipes.ingredients')}</div>
          <div className="text-slate-600 dark:text-slate-300">{effectiveIngredients(r, item.subs, item.adapt).map((ing) => `${tr(getFood(ing.foodId)?.name)} ${num((ing.grams / r.servings) * item.amount)} ${t('unit.g_short')}`).join(' · ')}</div>
          <div className="mb-1 mt-2 font-medium">{t('plan.instructions')}</div>
          <ol className="list-decimal space-y-1 ps-5 text-slate-600 dark:text-slate-300">{r.steps.map((s, i) => <li key={i}>{tr(s)}</li>)}</ol>
        </div>
      )}
    </li>
  )
}

export function DayEditor({ day, onChange, profile, onRegenerate, actual }: { day: DayPlan; onChange: (d: DayPlan) => void; profile: Profile; onRegenerate?: () => void; actual?: ReturnType<typeof sumNutrients> | null }) {
  const { t, tr, num } = useI18n()
  const toast = useToast()
  const [picker, setPicker] = useState<MealSlot | null>(null)
  const [choose, setChoose] = useState<MealSlot | null>(null)
  const tot = dayNutrients(day)
  const mutate = (fn: (d: DayPlan) => void) => {
    const n = structuredClone(day)
    fn(n)
    onChange(n)
  }
  // Recipes the profile can eat, best fit for the goal first.
  const allowed = useMemo(() => {
    const adapt = adaptFor(profile)
    return RECIPES.filter((r) => recipeAllowed(r, profile))
      .map((r) => ({ r, fit: goalFit(recipePerServing(r, {}, adapt), profile.goal) }))
      .sort((a, b) => b.fit - a.fit)
      .map((x) => x.r)
  }, [profile])
  return (
    <div className="space-y-3">
      <Card>
        <CardBody className="pt-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {day.training ? <Badge tone="violet"><Dumbbell className="h-3.5 w-3.5" />{t('plan.trainingDay')}{day.workoutTime ? ` · ${day.workoutTime}` : ''}</Badge> : <Badge><Moon className="h-3.5 w-3.5" />{t('plan.restDay')}</Badge>}
              <Button size="sm" variant="ghost" onClick={() => mutate((d) => { d.training = !d.training })}>{t('plan.toggleTraining')}</Button>
            </div>
            {onRegenerate && <Button size="sm" variant="outline" onClick={onRegenerate} data-testid="regenerate-day"><RefreshCw className="h-4 w-4" />{t('plan.regenerateDay')}</Button>}
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            {([['macro.calories', tot.kcal, day.targetKcal, 'bg-brand-500'], ['macro.protein', tot.protein, day.targetProtein, 'bg-indigo-500'], ['macro.carbs', tot.carbs, 0, 'bg-amber-500'], ['macro.fat', tot.fat, 0, 'bg-pink-500']] as [TKey, number, number, string][]).map(([k, v, max, c]) => (
              <div key={k}>
                <div className="mb-1 flex justify-between text-xs"><span className="text-slate-500">{t(k)}</span><span className="font-medium tabular-nums">{num(v)}{max ? ` / ${num(max)}` : ''}</span></div>
                {max ? <ProgressBar value={v} max={max} color={c} /> : <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800"><div className={`h-full rounded-full ${c}`} style={{ width: `${Math.min(100, (v * (k === 'macro.fat' ? 9 : 4) * 100) / Math.max(1, tot.kcal))}%` }} /></div>}
              </div>
            ))}
          </div>
          {actual && (
            <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 p-2.5 text-xs dark:bg-slate-800/50">
              <Scale className="h-4 w-4 text-slate-500" />
              <b>{t('plan.actual')}:</b> {num(actual.kcal)} {t('unit.kcal')} ({num(actual.kcal - tot.kcal)}) · {t('macro.p')} {num(actual.protein)} ({num(actual.protein - tot.protein)}) · {t('macro.c')} {num(actual.carbs)} · {t('macro.f')} {num(actual.fat)}
            </div>
          )}
        </CardBody>
      </Card>
      {day.meals.map((m) => {
        const n = mealNutrients(m)
        return (
          <Card key={m.slot} data-testid="plan-meal">
            <CardHeader
              title={<span className="flex items-center gap-2">{t(`slot.${m.slot}` as TKey)}{m.time && <span className="text-xs font-normal text-slate-500 ltr-nums">{m.time}</span>}</span>}
              subtitle={<span className="flex flex-wrap items-center gap-2"><MacroChips n={n} /><span className="text-xs">{t('plan.ofDaily', { n: num((n.kcal * 100) / Math.max(1, day.targetKcal)) })}</span></span>}
              action={
                <div className="flex gap-1">
                  <Button size="sm" variant="ghost" onClick={() => { onChange(replaceMeal(day, m.slot, profile, Date.now() % 1e9)); toast(t('plan.replaced')) }} title={t('plan.replace')} data-testid="replace-meal"><Shuffle className="h-4 w-4" /><span className="hidden sm:inline">{t('plan.replace')}</span></Button>
                  <Button size="sm" variant="ghost" onClick={() => setChoose(m.slot)} title={t('plan.choose')}><Pencil className="h-4 w-4" /></Button>
                  <Button size="sm" variant="ghost" onClick={() => setPicker(m.slot)} title={t('plan.addItem')}><Plus className="h-4 w-4" /></Button>
                </div>
              }
            />
            <CardBody>
              {m.items.length ? (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {m.items.map((it, i) => (
                    <ItemRow key={i} item={it} onAmount={(v) => mutate((d) => { d.meals.find((x) => x.slot === m.slot)!.items[i].amount = v })} onRemove={() => mutate((d) => { const mm = d.meals.find((x) => x.slot === m.slot)!; mm.items.splice(i, 1) })} />
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-400">{t('plan.emptyMeal')}</p>
              )}
            </CardBody>
          </Card>
        )
      })}
      <div className="flex flex-wrap gap-2">
        {SLOT_ORDER.filter((s) => !day.meals.some((m) => m.slot === s)).map((s) => (
          <Button key={s} size="sm" variant="outline" onClick={() => mutate((d) => { d.meals.push({ slot: s, items: [] }); d.meals.sort((a, b) => SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot)) })}><Plus className="h-3.5 w-3.5" />{t(`slot.${s}` as TKey)}</Button>
        ))}
        {day.meals.some((m) => !m.items.length) && <Button size="sm" variant="ghost" onClick={() => mutate((d) => { d.meals = d.meals.filter((m) => m.items.length) })}><Trash2 className="h-3.5 w-3.5" />{t('plan.removeEmpty')}</Button>}
        <Button size="sm" variant="ghost" onClick={() => mutate((d) => balanceDay(d, profile))}><Scale className="h-3.5 w-3.5" />{t('plan.rebalance')}</Button>
      </div>
      <FoodPicker open={!!picker} onClose={() => setPicker(null)} title={t('plan.addItem')} onPick={(r) => {
        mutate((d) => { d.meals.find((x) => x.slot === picker)!.items.push(r.recipeId ? { kind: 'recipe', refId: r.recipeId, amount: r.servings ?? 1, adapt: r.adapt } : { kind: 'food', refId: r.foodId!, amount: r.grams }) })
        setPicker(null)
      }} />
      <Modal open={!!choose} onClose={() => setChoose(null)} title={t('plan.choose')} wide>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {allowed.map((r) => (
            <button key={r.id} type="button" className="flex items-center gap-3 rounded-xl border border-slate-200 p-2 text-start hover:border-brand-400 dark:border-slate-700" onClick={() => { onChange(replaceMeal(day, choose!, profile, 1, r.id)); setChoose(null) }}>
              <RecipeImage recipe={r} size="sm" className="h-10 w-10 shrink-0 rounded-lg" />
              <span className="text-sm">{tr(r.name)}</span>
            </button>
          ))}
        </div>
      </Modal>
    </div>
  )
}

function DailyPlanner() {
  const { t, date: fmtDate } = useI18n()
  const profile = useProfile()
  const { data, update } = useStore()
  const toast = useToast()
  const rc = useReportCtx()
  const nav = useNavigate()
  const [date, setDate] = useState(today())
  const [day, setDay] = useState<DayPlan | null>(null)
  const gen = () => {
    const td = isTrainingDay(date, profile, data.workouts)
    setDay(generateDay({ date, training: td.training, workoutTime: td.time }, { profile, rng: mulberry32(Date.now() % 1e9), used: new Map() }))
  }
  const save = () => {
    if (!day) return
    const plan: MealPlan = { id: crypto.randomUUID(), name: `${t('plan.dailyPlan')} – ${fmtDate(day.date)}`, createdAt: new Date().toISOString(), startDate: day.date, length: 1, days: [day], grocery: {}, seed: 0 }
    update(['plans', 'activePlanId'], (d) => ({ ...d, plans: [plan, ...d.plans], activePlanId: plan.id }))
    toast(t('plan.saved'))
    nav(`/planner/${plan.id}`)
  }
  return (
    <div className="space-y-4">
      <Card>
        <CardBody className="flex flex-wrap items-end gap-3 pt-4">
          <Field label={t('common.date')} htmlFor="dp-date"><Input id="dp-date" type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className="w-44" /></Field>
          <Button onClick={gen} data-testid="generate-day"><Sparkles className="h-4 w-4" />{day ? t('plan.regenerate') : t('plan.generate')}</Button>
          {day && <Button variant="outline" onClick={save}><Save className="h-4 w-4" />{t('plan.saveDay')}</Button>}
          {day && <ExportBar compact filename={`smartfit-day-${day.date}`} build={() => <DayPlanReport c={rc} day={day} title={t('plan.dailyPlan')} />} />}
        </CardBody>
        <CardBody className="pt-0"><p className="text-xs text-slate-500"><Info className="me-1 inline h-3.5 w-3.5" />{t('plan.dailyHint')}</p></CardBody>
      </Card>
      {day ? <DayEditor day={day} onChange={setDay} profile={profile} onRegenerate={gen} /> : <EmptyState icon={<CalendarRange className="h-6 w-6" />} title={t('plan.noDay')} text={t('plan.noDayText')} action={<Button onClick={gen}><Sparkles className="h-4 w-4" />{t('plan.generate')}</Button>} />}
    </div>
  )
}

function PlansList() {
  const { t, num, date: fmtDate } = useI18n()
  const profile = useProfile()
  const { data, update } = useStore()
  const toast = useToast()
  const nav = useNavigate()
  const [length, setLength] = useState(7)
  const [start, setStart] = useState(today())
  const [name, setName] = useState('')
  const create = () => {
    const plan = generatePlan({ profile, startDate: start, length, name: name.trim() || t('plan.defaultName', { n: length }), workouts: data.workouts })
    update(['plans', 'activePlanId'], (d) => ({ ...d, plans: [plan, ...d.plans], activePlanId: plan.id }))
    toast(t('plan.created'))
    nav(`/planner/${plan.id}`)
  }
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader icon={<CalendarRange className="h-5 w-5" />} title={t('plan.newPlan')} subtitle={t('plan.newPlanSub')} />
        <CardBody className="grid grid-cols-1 gap-3 sm:grid-cols-4 sm:items-end">
          <Field label={t('plan.length')} htmlFor="pl-len">
            <div className="flex gap-1.5">{[7, 14, 30].map((n) => <Button key={n} size="sm" variant={length === n ? 'primary' : 'outline'} onClick={() => setLength(n)} data-testid={`len-${n}`}>{t('plan.days', { n: num(n) })}</Button>)}</div>
          </Field>
          <Field label={t('plan.start')} htmlFor="pl-start"><Input id="pl-start" type="date" value={start} onChange={(e) => e.target.value && setStart(e.target.value)} /></Field>
          <Field label={t('plan.name')} htmlFor="pl-name"><Input id="pl-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={t('plan.defaultName', { n: length })} /></Field>
          <Button onClick={create} data-testid="create-plan"><Sparkles className="h-4 w-4" />{t('plan.generate')}</Button>
        </CardBody>
      </Card>
      {data.plans.length ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.plans.map((p) => {
            const avg = p.days.reduce((s, d) => s + dayNutrients(d).kcal, 0) / Math.max(1, p.days.length)
            return (
              <Card key={p.id} className="transition hover:shadow-md">
                <Link to={`/planner/${p.id}`} className="block p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-semibold">{p.name}</div>
                    {data.activePlanId === p.id && <Badge tone="green"><Star className="h-3 w-3" />{t('plan.active')}</Badge>}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">{fmtDate(p.startDate)} · {t('plan.days', { n: num(p.length) })} · ≈{num(avg)} {t('unit.kcal')}/{t('plan.day')}</div>
                  <div className="mt-1 text-xs text-slate-500">{t('plan.trainingDays', { n: num(p.days.filter((d) => d.training).length) })}</div>
                </Link>
                <CardBody className="flex justify-end gap-1 pt-0">
                  {data.activePlanId !== p.id && <Button size="sm" variant="ghost" onClick={() => update(['activePlanId'], (d) => ({ ...d, activePlanId: p.id }))}><Star className="h-4 w-4" />{t('plan.setActive')}</Button>}
                  <Button size="sm" variant="ghost" onClick={() => update(['plans', 'activePlanId'], (d) => ({ ...d, plans: d.plans.filter((x) => x.id !== p.id), activePlanId: d.activePlanId === p.id ? null : d.activePlanId }))}><Trash2 className="h-4 w-4 text-rose-500" />{t('common.delete')}</Button>
                </CardBody>
              </Card>
            )
          })}
        </div>
      ) : (
        <EmptyState icon={<CalendarRange className="h-6 w-6" />} title={t('plan.noPlans')} text={t('plan.noPlansText')} />
      )}
    </div>
  )
}

export function PlanView() {
  const { id = '' } = useParams()
  const { t, num, date: fmtDate } = useI18n()
  const profile = useProfile()
  const { data, update } = useStore()
  const toast = useToast()
  const rc = useReportCtx()
  const plan = data.plans.find((p) => p.id === id)
  const [idx, setIdx] = useState(() => Math.max(0, plan?.days.findIndex((d) => d.date === today()) ?? 0))
  const [tab, setTab] = useState<'days' | 'grocery' | 'compare'>('days')
  const [rename, setRename] = useState<string | null>(null)
  if (!plan) return <EmptyState title={t('common.notFound')} action={<Link to="/planner"><Button>{t('common.back')}</Button></Link>} />
  const day = plan.days[Math.min(idx, plan.days.length - 1)]
  const setPlan = (p: MealPlan) => update(['plans'], (d) => ({ ...d, plans: d.plans.map((x) => (x.id === p.id ? p : x)) }))
  const actualFor = (date: string) => {
    const es = data.foodLog.filter((e) => e.date === date)
    return es.length ? sumNutrients(es.map(entryNutrients)) : null
  }
  return (
    <div className="space-y-4">
      <Link to="/planner?tab=plans" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-brand-600"><ArrowLeft className="h-4 w-4 rtl:rotate-180" />{t('plan.myPlans')}</Link>
      <PageHeader
        title={<span className="flex items-center gap-2">{plan.name}<Button variant="ghost" size="icon" onClick={() => setRename(plan.name)} aria-label={t('common.rename')}><Pencil className="h-4 w-4" /></Button></span>}
        subtitle={`${fmtDate(plan.startDate)} · ${t('plan.days', { n: num(plan.length) })}`}
        actions={<>
          {data.activePlanId !== plan.id && <Button variant="subtle" size="sm" onClick={() => update(['activePlanId'], (d) => ({ ...d, activePlanId: plan.id }))}><Star className="h-4 w-4" />{t('plan.setActive')}</Button>}
          <ExportBar filename={`smartfit-plan-${plan.startDate}`} build={() => <PlanReport c={rc} plan={plan} />} share={{ kind: 'plan', title: plan.name, data: plan }} />
        </>}
      />
      <Tabs value={tab} onChange={setTab} items={[{ value: 'days', label: t('plan.days_tab') }, { value: 'grocery', label: <span className="inline-flex items-center gap-1.5"><ListChecks className="h-4 w-4" />{t('grocery.title')}</span> }, { value: 'compare', label: t('plan.compare') }]} />
      {tab === 'days' && (
        <>
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin">
            {plan.days.map((d, i) => {
              const k = dayNutrients(d).kcal
              return (
                <button key={d.date} type="button" onClick={() => setIdx(i)} className={`min-w-[84px] rounded-xl border px-3 py-2 text-center text-xs transition ${i === idx ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/30' : 'border-slate-200 bg-white hover:border-brand-300 dark:border-slate-700 dark:bg-slate-900'}`}>
                  <div className="font-semibold">{fmtDate(d.date, { weekday: 'short' })}</div>
                  <div className="text-slate-500">{fmtDate(d.date, { month: 'short', day: 'numeric' })}</div>
                  <div className="mt-1 flex items-center justify-center gap-1">{d.training ? <Dumbbell className="h-3 w-3 text-indigo-500" /> : <Moon className="h-3 w-3 text-slate-400" />}{num(k)}</div>
                </button>
              )
            })}
          </div>
          <div className="flex justify-end"><ExportBar compact filename={`smartfit-day-${day.date}`} build={() => <DayPlanReport c={rc} day={day} title={plan.name} />} /></div>
          <DayEditor
            day={day}
            profile={profile}
            actual={actualFor(day.date)}
            onChange={(nd) => setPlan({ ...plan, days: plan.days.map((d, i) => (i === idx ? nd : d)) })}
            onRegenerate={() => { setPlan(regenerateDay(plan, idx, profile, data.workouts)); toast(t('plan.dayRegenerated')) }}
          />
        </>
      )}
      {tab === 'grocery' && <GroceryList plan={plan} onChange={setPlan} />}
      {tab === 'compare' && (
        <Card>
          <CardHeader title={t('plan.compare')} subtitle={t('plan.compareSub')} />
          <CardBody className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead><tr className="border-b border-slate-200 text-start text-xs text-slate-500 dark:border-slate-700"><th className="py-2 text-start">{t('common.date')}</th><th className="text-start">{t('plan.planned')}</th><th className="text-start">{t('plan.actual')}</th><th className="text-start">Δ {t('unit.kcal')}</th><th className="text-start">{t('plan.planned')} {t('macro.p')}</th><th className="text-start">{t('plan.actual')} {t('macro.p')}</th></tr></thead>
              <tbody>
                {plan.days.map((d) => {
                  const p = dayNutrients(d)
                  const a = actualFor(d.date)
                  return (
                    <tr key={d.date} className="border-b border-slate-100 dark:border-slate-800">
                      <td className="py-2">{fmtDate(d.date, { weekday: 'short', month: 'short', day: 'numeric' })}</td>
                      <td className="tabular-nums">{num(p.kcal)}</td>
                      <td className="tabular-nums">{a ? num(a.kcal) : '—'}</td>
                      <td className={`tabular-nums ${a && Math.abs(a.kcal - p.kcal) > p.kcal * 0.1 ? 'text-amber-600' : ''}`}>{a ? num(a.kcal - p.kcal) : '—'}</td>
                      <td className="tabular-nums">{num(p.protein)}</td>
                      <td className="tabular-nums">{a ? num(a.protein) : '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-slate-500">{t('plan.compareHint')}</p>
          </CardBody>
        </Card>
      )}
      <Modal open={rename !== null} onClose={() => setRename(null)} title={t('common.rename')} footer={<Button onClick={() => { if (rename?.trim()) setPlan({ ...plan, name: rename.trim() }); setRename(null) }}>{t('common.save')}</Button>}>
        <Input value={rename ?? ''} onChange={(e) => setRename(e.target.value)} aria-label={t('plan.name')} />
      </Modal>
    </div>
  )
}

export default function PlannerPage() {
  const { t } = useI18n()
  const tg = useTargets()
  const [params, setParams] = useSearchParams()
  const tab: 'day' | 'plans' = params.get('tab') === 'plans' ? 'plans' : 'day'
  const setTab = (v: 'day' | 'plans') => setParams(v === 'plans' ? { tab: 'plans' } : {}, { replace: true })
  const { num } = useI18n()
  return (
    <div className="space-y-4">
      <PageHeader title={t('plan.title')} subtitle={t('plan.subtitle', { kcal: num(tg.calories), p: num(tg.proteinG) })} />
      <WarningsList />
      {tg.warnings.length > 0 && <Notice tone="blue">{t('plan.safetyNote')}</Notice>}
      <Tabs value={tab} onChange={setTab} items={[{ value: 'day', label: t('plan.tabDay') }, { value: 'plans', label: t('plan.tabPlans') }]} />
      {tab === 'day' ? <DailyPlanner /> : <PlansList />}
    </div>
  )
}
