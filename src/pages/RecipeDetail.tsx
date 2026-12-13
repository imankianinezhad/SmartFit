import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Clock, Flame, Heart, Minus, Plus, Users, ChefHat, NotebookPen, CalendarPlus, ArrowLeftRight, Utensils } from 'lucide-react'
import type { MealSlot, PlanItem } from '@/types'
import { useI18n } from '@/i18n/I18nProvider'
import type { TKey } from '@/i18n/en'
import { useStore } from '@/store/AppStore'
import { getRecipe, effectiveIngredients, getFood, recipeFlags, recipePerServing, recipeServingWeight, recipeTotal, type Subs } from '@/engine/foods'
import { substitutesFor } from '@/data/foods'
import { scaleNutrients } from '@/engine/nutrition'
import { SLOT_ORDER } from '@/engine/planner'
import { Badge, Button, Card, CardBody, CardHeader, EmptyState, Field, Modal, Notice, Select } from '@/components/ui'
import { MacroChips, NutritionTable, RecipeImage } from '@/components/nutrition'
import { useToast } from '@/components/Toast'
import { ExportBar } from '@/components/Export'
import { RecipeReport } from '@/components/Reports'
import { useReportCtx } from '@/components/useReportCtx'
import { today, uid } from '@/lib/utils'

export default function RecipeDetailPage() {
  const { id = '' } = useParams()
  const { t, tr, num } = useI18n()
  const { data, update } = useStore()
  const toast = useToast()
  const rc = useReportCtx()
  const r = getRecipe(id)
  const [servings, setServings] = useState(r?.servings ?? 1)
  const [subs, setSubs] = useState<Subs>({})
  const [modal, setModal] = useState<'log' | 'plan' | null>(null)
  const [slot, setSlot] = useState<MealSlot>('lunch')
  const [planId, setPlanId] = useState(data.activePlanId ?? data.plans[0]?.id ?? '')
  const [dayIdx, setDayIdx] = useState(0)

  const per = useMemo(() => (r ? recipePerServing(r, subs) : null), [r, subs])
  const base = useMemo(() => (r ? recipePerServing(r) : null), [r])
  if (!r || !per || !base) return <EmptyState title={t('common.notFound')} action={<Link to="/recipes"><Button>{t('common.back')}</Button></Link>} />

  const factor = servings / r.servings
  const total = scaleNutrients(recipeTotal(r, subs), factor)
  const flags = recipeFlags(r, subs)
  const fav = data.favorites.includes(r.id)
  const plan = data.plans.find((p) => p.id === planId)
  const subCount = Object.keys(subs).length

  const addToLog = () => {
    update(['foodLog'], (d) => ({ ...d, foodLog: [...d.foodLog, { id: uid(), date: today(), slot, recipeId: r.id, quantity: 1, unit: 'serving', servings: 1, grams: recipeServingWeight(r), createdAt: new Date().toISOString() }] }))
    setModal(null)
    toast(t('log.added'))
  }
  const addToPlan = () => {
    if (!plan) return
    const item: PlanItem = { kind: 'recipe', refId: r.id, amount: 1, subs: subCount ? subs : undefined }
    update(['plans'], (d) => ({
      ...d,
      plans: d.plans.map((p) => {
        if (p.id !== plan.id) return p
        const days = structuredClone(p.days)
        const day = days[dayIdx]
        const meal = day.meals.find((m) => m.slot === slot)
        if (meal) meal.items.push(item)
        else day.meals.push({ slot, items: [item] })
        day.meals.sort((a, b) => SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot))
        return { ...p, days }
      }),
    }))
    setModal(null)
    toast(t('recipes.addedToPlan'))
  }

  return (
    <div className="space-y-4">
      <Link to="/recipes" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-brand-600"><ArrowLeft className="h-4 w-4 rtl:rotate-180" />{t('recipes.title')}</Link>
      <Card className="overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-5">
          <RecipeImage recipe={r} size="lg" className="h-56 md:col-span-2 md:h-full" />
          <div className="space-y-3 p-5 md:col-span-3">
            <div className="flex flex-wrap gap-1.5">
              <Badge>{t(`cuisine.${r.cuisine}` as TKey)}</Badge>
              {r.mealTypes.map((m) => <Badge key={m} tone="blue">{t(`mealType.${m}` as TKey)}</Badge>)}
              {flags.vegan ? <Badge tone="green">{t('diet.vegan')}</Badge> : flags.vegetarian && <Badge tone="green">{t('diet.vegetarian')}</Badge>}
              {flags.glutenFree && <Badge tone="amber">{t('diet.gluten_free')}</Badge>}
              {r.tags?.filter((x) => x !== 'vegan' && x !== 'vegetarian').map((x) => <Badge key={x} tone="violet">{t(`tag.${x}` as TKey)}</Badge>)}
            </div>
            <div>
              <h1 className="text-2xl font-bold sm:text-3xl">{r.name.en}</h1>
              <div className="font-fa text-xl text-slate-600 dark:text-slate-300" dir="rtl">{r.name.fa}</div>
            </div>
            <p className="text-slate-600 dark:text-slate-300">{tr(r.description)}</p>
            <div className="flex flex-wrap gap-4 text-sm text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4" />{t('recipes.prep')} {num(r.prepMin)} · {t('recipes.cook')} {num(r.cookMin)} {t('unit.min')}</span>
              <span className="inline-flex items-center gap-1.5"><ChefHat className="h-4 w-4" />{t(`difficulty.${r.difficulty}` as TKey)}</span>
              <span className="inline-flex items-center gap-1.5"><Utensils className="h-4 w-4" />{t('recipes.portion')}: {tr(r.portion)} (≈{num(recipeServingWeight(r))} {t('unit.g_short')})</span>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button variant={fav ? 'subtle' : 'outline'} onClick={() => update(['favorites'], (d) => ({ ...d, favorites: fav ? d.favorites.filter((x) => x !== r.id) : [...d.favorites, r.id] }))}><Heart className={`h-4 w-4 ${fav ? 'fill-rose-500 text-rose-500' : ''}`} />{fav ? t('recipes.saved') : t('recipes.save')}</Button>
              <Button variant="outline" onClick={() => setModal('log')}><NotebookPen className="h-4 w-4" />{t('recipes.addToLog')}</Button>
              <Button variant="outline" onClick={() => setModal('plan')} disabled={!data.plans.length} title={!data.plans.length ? t('recipes.noPlans') : undefined}><CalendarPlus className="h-4 w-4" />{t('recipes.addToPlan')}</Button>
            </div>
            <ExportBar filename={`smartfit-recipe-${r.id}`} build={() => <RecipeReport c={rc} recipe={r} servings={servings} subs={subs} />} share={{ kind: 'recipe', title: tr(r.name), data: { recipeId: r.id, servings, subs } }} />
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title={t('recipes.ingredients')} subtitle={t('recipes.ingredientsSub')} action={
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-slate-400" />
              <Button variant="outline" size="icon" onClick={() => setServings(Math.max(1, servings - 1))} aria-label={t('common.decrease')}><Minus className="h-4 w-4" /></Button>
              <span className="w-16 text-center text-sm font-semibold tabular-nums" data-testid="servings">{num(servings)} {t('unit.serving')}</span>
              <Button variant="outline" size="icon" onClick={() => setServings(servings + 1)} aria-label={t('common.increase')}><Plus className="h-4 w-4" /></Button>
            </div>
          } />
          <CardBody>
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {effectiveIngredients(r, subs).map((ing) => {
                const f = getFood(ing.foodId)
                const options = substitutesFor(ing.originalId)
                return (
                  <li key={ing.originalId} className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <span className="font-medium">{tr(f?.name)}</span>
                      {ing.optional && <span className="ms-2 text-xs text-slate-500">({t('recipes.optional')})</span>}
                      {ing.substituted && <Badge tone="amber" className="ms-2">{t('recipes.substituted')}</Badge>}
                      {f?.canadian && <div className="text-xs text-slate-500">{tr(f.canadian)}</div>}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="whitespace-nowrap text-sm tabular-nums">{num(ing.grams * factor)} {t('unit.g_short')}</span>
                      {options.length > 0 && (
                        <Select className="h-8 w-48 text-xs" value={subs[ing.originalId] ?? ''} aria-label={t('recipes.replace')} onChange={(e) => setSubs((s) => { const n = { ...s }; if (e.target.value) n[ing.originalId] = e.target.value; else delete n[ing.originalId]; return n })}>
                          <option value="">{t('recipes.original')}</option>
                          {options.map((o) => <option key={o.to} value={o.to}>⇄ {tr(getFood(o.to)?.name)}</option>)}
                        </Select>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
            {subCount > 0 && (
              <Notice tone="amber" icon={<ArrowLeftRight className="h-4 w-4" />} className="mt-3">
                <div className="font-medium">{t('recipes.subImpact')}</div>
                <div className="tabular-nums">Δ {num(per.kcal - base.kcal)} {t('unit.kcal')} · {t('macro.p')} {num(per.protein - base.protein, 1)} · {t('macro.c')} {num(per.carbs - base.carbs, 1)} · {t('macro.f')} {num(per.fat - base.fat, 1)} {t('recipes.perServingShort')}</div>
                <ul className="list-disc ps-5 text-xs">{Object.keys(subs).map((from) => <li key={from}>{tr(substitutesFor(from).find((s) => s.to === subs[from])?.reason)}</li>)}</ul>
              </Notice>
            )}
          </CardBody>
        </Card>
        <Card>
          <CardHeader icon={<Flame className="h-5 w-5" />} title={t('recipes.perServing')} />
          <CardBody>
            <NutritionTable n={per} />
            <div className="mt-3 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/60">
              <div className="mb-1 text-xs text-slate-500">{t('recipes.totalFor', { n: num(servings) })}</div>
              <MacroChips n={total} />
            </div>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader title={t('recipes.instructions')} />
        <CardBody>
          <ol className="space-y-3">
            {r.steps.map((s, i) => (
              <li key={i} className="flex gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-600 text-sm font-semibold text-white">{num(i + 1)}</span>
                <p className="pt-0.5 leading-relaxed">{tr(s)}</p>
              </li>
            ))}
          </ol>
        </CardBody>
      </Card>

      <Modal open={modal === 'log'} onClose={() => setModal(null)} title={t('recipes.addToLog')} footer={<Button onClick={addToLog}>{t('common.add')}</Button>}>
        <Field label={t('plan.meal')} htmlFor="slot-log"><Select id="slot-log" value={slot} onChange={(e) => setSlot(e.target.value as MealSlot)}>{SLOT_ORDER.map((s) => <option key={s} value={s}>{t(`slot.${s}` as TKey)}</option>)}</Select></Field>
        <p className="mt-2 text-sm text-slate-500">{t('recipes.logNote')}</p>
      </Modal>
      <Modal open={modal === 'plan'} onClose={() => setModal(null)} title={t('recipes.addToPlan')} footer={<Button onClick={addToPlan} disabled={!plan}>{t('common.add')}</Button>}>
        <div className="space-y-3">
          <Field label={t('plan.plan')} htmlFor="pl"><Select id="pl" value={planId} onChange={(e) => { setPlanId(e.target.value); setDayIdx(0) }}>{data.plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field>
          {plan && <Field label={t('common.date')} htmlFor="pd"><Select id="pd" value={dayIdx} onChange={(e) => setDayIdx(Number(e.target.value))}>{plan.days.map((d, i) => <option key={d.date} value={i}>{rc.date(d.date, { weekday: 'short', month: 'short', day: 'numeric' })}</option>)}</Select></Field>}
          <Field label={t('plan.meal')} htmlFor="ps"><Select id="ps" value={slot} onChange={(e) => setSlot(e.target.value as MealSlot)}>{SLOT_ORDER.map((s) => <option key={s} value={s}>{t(`slot.${s}` as TKey)}</option>)}</Select></Field>
        </div>
      </Modal>
    </div>
  )
}
