import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Plus, Trash2, Droplets, CalendarCheck, Copy } from 'lucide-react'
import type { FoodLogEntry, MealSlot, UnitId } from '@/types'
import { useI18n } from '@/i18n/I18nProvider'
import type { TKey } from '@/i18n/en'
import { useStore, useTargets } from '@/store/AppStore'
import { Button, Card, CardBody, CardHeader, EmptyState, Input, PageHeader, ProgressBar, Select } from '@/components/ui'
import { FoodPicker, MacroChips, MACRO_COLORS, RecipeImage, useUnitLabel, type PickResult } from '@/components/nutrition'
import { foodUnits, getFood, getRecipe, gramsFor, recipeServingsFor, recipeServingWeight, recipeUnits, RECIPE_UNIT_G, unitGrams } from '@/engine/foods'
import { entryNutrients } from '@/engine/micronutrients'
import { sumNutrients } from '@/engine/nutrition'
import { SLOT_ORDER } from '@/engine/planner'
import { addDays, today, uid } from '@/lib/utils'
import { useToast } from '@/components/Toast'
import { ExportBar } from '@/components/Export'
import { NutritionReport } from '@/components/Reports'
import { useReportCtx } from '@/components/useReportCtx'
import { analyzeMicros } from '@/engine/micronutrients'

export function recalcEntry(e: FoodLogEntry, quantity: number, unit: UnitId): FoodLogEntry {
  if (e.recipeId) {
    const r = getRecipe(e.recipeId)
    if (!r) return e
    const servings = recipeServingsFor(r, quantity, unit, e.adapt)
    return { ...e, quantity, unit, servings: Math.round(servings * 100) / 100, grams: Math.round(recipeServingWeight(r, e.adapt) * servings) }
  }
  const f = e.foodId ? getFood(e.foodId) : undefined
  if (!f) return e
  return { ...e, quantity, unit, grams: Math.round(gramsFor(f, quantity, unit) * 10) / 10 }
}

function EntryRow({ e, onChange, onDelete }: { e: FoodLogEntry; onChange: (e: FoodLogEntry) => void; onDelete: () => void }) {
  const { t, tr, num } = useI18n()
  const unitLabel = useUnitLabel()
  const n = entryNutrients(e)
  const r = e.recipeId ? getRecipe(e.recipeId) : undefined
  const f = e.foodId ? getFood(e.foodId) : undefined
  const units = r ? recipeUnits() : f ? foodUnits(f) : ['g' as UnitId]
  return (
    <li className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center" data-testid="log-entry">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {r ? <RecipeImage recipe={r} size="sm" className="h-10 w-10 shrink-0 rounded-lg" /> : <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-slate-100 text-lg dark:bg-slate-800">🍽️</div>}
        <div className="min-w-0">
          <div className="truncate font-medium">{tr(r?.name ?? f?.name) || '—'}</div>
          <div className="text-xs text-slate-500">≈ {num(e.grams)} {t('unit.g_short')} · {num(n.kcal)} {t('unit.kcal')} · {t('macro.p')} {num(n.protein)} · {t('macro.c')} {num(n.carbs)} · {t('macro.f')} {num(n.fat)}</div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Input type="number" min={0} step="any" className="h-9 w-20" value={e.quantity} aria-label={t('log.quantity')} onChange={(ev) => onChange(recalcEntry(e, Math.max(0, Number(ev.target.value)), e.unit))} />
        <Select className="h-9 min-w-0 flex-1 sm:w-40 sm:flex-none" value={e.unit} aria-label={t('log.unit')} onChange={(ev) => onChange(recalcEntry(e, e.quantity, ev.target.value as UnitId))}>
          {units.map((u) => <option key={u} value={u}>{unitLabel(u, r ? (u === 'serving' ? recipeServingWeight(r, e.adapt) : RECIPE_UNIT_G[u]) : f ? unitGrams(f, u) : undefined)}</option>)}
        </Select>
        <Button variant="ghost" size="icon" onClick={onDelete} aria-label={t('common.delete')}><Trash2 className="h-4 w-4 text-rose-500" /></Button>
      </div>
    </li>
  )
}

export default function FoodLogPage() {
  const { t, num, date: fmtDate } = useI18n()
  const { data, update } = useStore()
  const tg = useTargets()
  const toast = useToast()
  const rc = useReportCtx()
  const [date, setDate] = useState(today())
  const [pickSlot, setPickSlot] = useState<MealSlot | null>(null)

  const entries = useMemo(() => data.foodLog.filter((e) => e.date === date), [data.foodLog, date])
  const totals = useMemo(() => sumNutrients(entries.map(entryNutrients)), [entries])
  const water = data.water.filter((w) => w.date === date).reduce((s, w) => s + w.ml, 0)
  const slots = SLOT_ORDER.filter((s) => data.profile?.mealSlots.includes(s) || s === 'pre_workout' || s === 'post_workout' || entries.some((e) => e.slot === s))

  const add = (slot: MealSlot, r: PickResult) => {
    const entry: FoodLogEntry = { id: uid(), date, slot, foodId: r.foodId, recipeId: r.recipeId, adapt: r.adapt, quantity: r.quantity, unit: r.unit, grams: r.grams, servings: r.servings, createdAt: new Date().toISOString() }
    update(['foodLog'], (d) => ({ ...d, foodLog: [...d.foodLog, entry] }))
    setPickSlot(null)
    toast(t('log.added'))
  }
  const change = (e: FoodLogEntry) => update(['foodLog'], (d) => ({ ...d, foodLog: d.foodLog.map((x) => (x.id === e.id ? e : x)) }))
  const del = (id: string) => update(['foodLog'], (d) => ({ ...d, foodLog: d.foodLog.filter((x) => x.id !== id) }))
  const addWater = (ml: number) => update(['water'], (d) => ({ ...d, water: [...d.water, { id: uid(), date, ml }] }))
  const resetWater = () => update(['water'], (d) => ({ ...d, water: d.water.filter((w) => w.date !== date) }))

  const activePlan = data.plans.find((p) => p.id === data.activePlanId)
  const planDay = activePlan?.days.find((d) => d.date === date)
  const logPlan = () => {
    if (!planDay) return
    const newEntries: FoodLogEntry[] = planDay.meals.flatMap((m) => m.items.map((it) => {
      if (it.kind === 'recipe') {
        const r = getRecipe(it.refId)!
        return { id: uid(), date, slot: m.slot, recipeId: it.refId, adapt: it.adapt, quantity: it.amount, unit: 'serving' as UnitId, servings: it.amount, grams: Math.round(recipeServingWeight(r, it.adapt) * it.amount), createdAt: new Date().toISOString() }
      }
      return { id: uid(), date, slot: m.slot, foodId: it.refId, quantity: it.amount, unit: 'g' as UnitId, grams: it.amount, createdAt: new Date().toISOString() }
    }))
    update(['foodLog'], (d) => ({ ...d, foodLog: [...d.foodLog, ...newEntries] }))
    toast(t('log.planLogged'))
  }
  const copyYesterday = () => {
    const y = data.foodLog.filter((e) => e.date === addDays(date, -1))
    if (!y.length) return toast(t('log.nothingYesterday'), 'info')
    update(['foodLog'], (d) => ({ ...d, foodLog: [...d.foodLog, ...y.map((e) => ({ ...e, id: uid(), date, createdAt: new Date().toISOString() }))] }))
    toast(t('log.copied'))
  }

  const bars: [TKey, number, number, string][] = [
    ['macro.calories', totals.kcal, tg.calories, 'bg-brand-500'],
    ['macro.protein', totals.protein, tg.proteinG, 'bg-indigo-500'],
    ['macro.carbs', totals.carbs, tg.carbsG, 'bg-amber-500'],
    ['macro.fat', totals.fat, tg.fatG, 'bg-pink-500'],
    ['macro.fiber', totals.fiber, tg.fiberG, 'bg-lime-500'],
  ]

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('log.title')}
        subtitle={t('log.subtitle')}
        actions={<ExportBar compact filename={`smartfit-nutrition-${date}`} build={() => {
          const a = analyzeMicros(data.profile!, data.foodLog, [date], data.supplements)
          return <NutritionReport c={rc} title={t('report.nutritionDay')} subtitle={fmtDate(date, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} totals={totals} target={{ kcal: tg.calories, protein: tg.proteinG }} rows={a.rows} days={a.daysWithData} />
        }} />}
      />
      <Card>
        <CardBody className="flex flex-wrap items-center justify-between gap-3 pt-4">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={() => setDate(addDays(date, -1))} aria-label={t('common.previous')}><ChevronLeft className="h-4 w-4 rtl:rotate-180" /></Button>
            <Input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className="w-44" aria-label={t('common.date')} />
            <Button variant="outline" size="icon" onClick={() => setDate(addDays(date, 1))} aria-label={t('common.next')}><ChevronRight className="h-4 w-4 rtl:rotate-180" /></Button>
            {date !== today() && <Button variant="ghost" size="sm" onClick={() => setDate(today())}>{t('common.today')}</Button>}
          </div>
          <div className="text-sm text-slate-500">{fmtDate(date, { weekday: 'long', month: 'long', day: 'numeric' })}</div>
          <div className="flex gap-2">
            {planDay && <Button variant="subtle" size="sm" onClick={logPlan}><CalendarCheck className="h-4 w-4" />{t('log.logPlan')}</Button>}
            <Button variant="outline" size="sm" onClick={copyYesterday}><Copy className="h-4 w-4" />{t('log.copyYesterday')}</Button>
          </div>
        </CardBody>
        <CardBody className="grid grid-cols-1 gap-3 sm:grid-cols-5">
          {bars.map(([k, v, max, c]) => (
            <div key={k}>
              <div className="mb-1 flex justify-between text-xs"><span className="text-slate-500">{t(k)}</span><span className="tabular-nums font-medium">{num(v)} / {num(max)}</span></div>
              <ProgressBar value={v} max={max} color={c} />
            </div>
          ))}
        </CardBody>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {slots.map((slot) => {
            const list = entries.filter((e) => e.slot === slot)
            const n = sumNutrients(list.map(entryNutrients))
            return (
              <Card key={slot}>
                <CardHeader title={t(`slot.${slot}` as TKey)} subtitle={list.length ? <MacroChips n={n} className="mt-1" /> : undefined} action={<Button size="sm" variant="subtle" onClick={() => setPickSlot(slot)} data-testid={`add-${slot}`}><Plus className="h-4 w-4" />{t('common.add')}</Button>} />
                <CardBody>
                  {list.length ? (
                    <ul className="divide-y divide-slate-100 dark:divide-slate-800">{list.map((e) => <EntryRow key={e.id} e={e} onChange={change} onDelete={() => del(e.id)} />)}</ul>
                  ) : (
                    <p className="py-2 text-sm text-slate-400">{t('log.empty')}</p>
                  )}
                </CardBody>
              </Card>
            )
          })}
        </div>
        <div className="space-y-4">
          <Card>
            <CardHeader icon={<Droplets className="h-5 w-5" />} title={t('log.water')} subtitle={`${num(water)} / ${num(tg.waterMl)} ${t('unit.ml')}`} />
            <CardBody>
              <ProgressBar value={water} max={tg.waterMl} color="bg-sky-500" />
              <div className="mt-3 grid grid-cols-3 gap-2">
                {[250, 500, 750].map((ml) => <Button key={ml} variant="outline" size="sm" onClick={() => addWater(ml)}>+{num(ml)}</Button>)}
              </div>
              {water > 0 && <Button variant="ghost" size="sm" className="mt-2 w-full" onClick={resetWater}>{t('log.resetWater')}</Button>}
            </CardBody>
          </Card>
          <Card>
            <CardHeader title={t('log.summary')} />
            <CardBody>
              {entries.length ? (
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span>{t('dash.remaining')}</span><b className="tabular-nums" style={{ color: MACRO_COLORS.kcal }}>{num(tg.calories - totals.kcal)} {t('unit.kcal')}</b></div>
                  <div className="flex justify-between"><span>{t('calc.remaining')} ({t('macro.protein')})</span><b className="tabular-nums" style={{ color: MACRO_COLORS.protein }}>{num(Math.max(0, tg.proteinG - totals.protein))} {t('unit.g_short')}</b></div>
                  <div className="flex justify-between"><span>{t('micro.sodium')}</span><b className="tabular-nums">{num(totals.sodium)} mg</b></div>
                </div>
              ) : (
                <EmptyState title={t('log.noEntries')} text={t('log.noEntriesText')} />
              )}
            </CardBody>
          </Card>
        </div>
      </div>
      <FoodPicker open={!!pickSlot} onClose={() => setPickSlot(null)} onPick={(r) => pickSlot && add(pickSlot, r)} title={pickSlot ? `${t('log.addTo')} ${t(`slot.${pickSlot}` as TKey)}` : undefined} />
    </div>
  )
}
