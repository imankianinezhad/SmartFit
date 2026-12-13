import type { ReactNode } from 'react'
import type { DayPlan, FitnessGoal, MealPlan, Nutrients, ProgressEntry, SupplementScheduleItem, SupplementLog, WorkoutLog } from '@/types'
import type { TFn } from '@/i18n/I18nProvider'
import type { TKey } from '@/i18n/en'
import { getFood, getRecipe, effectiveIngredients, recipePerServing, type Subs } from '@/engine/foods'
import { dayNutrients, mealNutrients, type GroceryLine } from '@/engine/planner'
import { scaleNutrients, sumNutrients } from '@/engine/nutrition'
import { SUPPLEMENT_MAP } from '@/data/supplements'
import type { MicroRow } from '@/engine/micronutrients'
import { MICRO_UNITS } from '@/data/dri'
import type { RecipeWithWeight } from '@/data/recipes'
import type { Bi } from '@/types'

/** Printable report templates. Colours are fixed (no dark mode) so PDFs always look the same. */

export interface RCtx {
  t: TFn
  tr: (b: Bi | undefined) => string
  num: (n: number, d?: number) => string
  date: (iso: string, o?: Intl.DateTimeFormatOptions) => string
  userName: string
}

const th = 'border-b border-slate-300 bg-slate-100 px-2 py-1.5 text-start text-[11px] font-semibold text-slate-700'
const td = 'border-b border-slate-200 px-2 py-1.5 text-[11px] text-slate-800 align-top'

export function ReportShell({ c, title, subtitle, children }: { c: RCtx; title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="bg-white p-8 text-slate-900" style={{ width: 794 }}>
      <div data-pdf-block className="mb-5 flex items-center justify-between border-b-2 border-emerald-600 pb-3">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-600 text-lg font-bold text-white">S</div>
          <div>
            <div className="text-lg font-bold text-emerald-700">SmartFit Nutrition</div>
            <div className="text-[11px] text-slate-500">{c.t('app.tagline')}</div>
          </div>
        </div>
        <div className="text-end text-[11px] text-slate-600">
          <div>{c.t('report.preparedFor')}: <b>{c.userName || '—'}</b></div>
          <div>{c.t('report.generated')}: {c.date(new Date().toISOString(), { year: 'numeric', month: 'long', day: 'numeric' })}</div>
        </div>
      </div>
      <div data-pdf-block className="mb-4">
        <h1 className="text-2xl font-bold">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-600">{subtitle}</p>}
      </div>
      {children}
      <div data-pdf-block className="mt-6 border-t border-slate-200 pt-3 text-[10px] leading-relaxed text-slate-500">
        {c.t('report.disclaimer')}
        <div className="mt-1">{c.t('app.developer')}: Iman Kiani · imankiani.com</div>
      </div>
    </div>
  )
}

function Totals({ c, n, target }: { c: RCtx; n: Nutrients; target?: { kcal: number; protein: number } }) {
  const cells: [TKey, string][] = [
    ['macro.calories', `${c.num(n.kcal)}${target ? ` / ${c.num(target.kcal)}` : ''} ${c.t('unit.kcal')}`],
    ['macro.protein', `${c.num(n.protein)}${target ? ` / ${c.num(target.protein)}` : ''} ${c.t('unit.g_short')}`],
    ['macro.carbs', `${c.num(n.carbs)} ${c.t('unit.g_short')}`],
    ['macro.fat', `${c.num(n.fat)} ${c.t('unit.g_short')}`],
    ['macro.fiber', `${c.num(n.fiber)} ${c.t('unit.g_short')}`],
  ]
  return (
    <div className="grid grid-cols-5 gap-2">
      {cells.map(([k, v]) => (
        <div key={k} className="rounded-lg bg-emerald-50 p-2">
          <div className="text-[10px] text-slate-500">{c.t(k)}</div>
          <div className="text-[12px] font-semibold">{v}</div>
        </div>
      ))}
    </div>
  )
}

export function itemLabel(c: RCtx, kind: 'recipe' | 'food', refId: string, amount: number): string {
  if (kind === 'recipe') return `${c.tr(getRecipe(refId)?.name)} × ${c.num(amount, 2)} ${c.t('unit.serving')}`
  return `${c.tr(getFood(refId)?.name)} · ${c.num(amount)} ${c.t('unit.g_short')}`
}

export function DayTable({ c, day }: { c: RCtx; day: DayPlan }) {
  const tot = dayNutrients(day)
  return (
    <div data-pdf-block className="mb-4">
      <table className="w-full border-collapse">
        <thead>
          <tr>
            <th className={th}>{c.t('plan.meal')}</th>
            <th className={th}>{c.t('plan.foods')}</th>
            <th className={th}>{c.t('unit.kcal')}</th>
            <th className={th}>{c.t('macro.p')}</th>
            <th className={th}>{c.t('macro.c')}</th>
            <th className={th}>{c.t('macro.f')}</th>
            <th className={th}>%</th>
          </tr>
        </thead>
        <tbody>
          {day.meals.map((m) => {
            const n = mealNutrients(m)
            return (
              <tr key={m.slot}>
                <td className={td}>
                  <b>{c.t(`slot.${m.slot}` as TKey)}</b>
                  {m.time && <div className="text-slate-500">{m.time}</div>}
                </td>
                <td className={td}>{m.items.map((it, i) => <div key={i}>{itemLabel(c, it.kind, it.refId, it.amount)}</div>)}</td>
                <td className={td}>{c.num(n.kcal)}</td>
                <td className={td}>{c.num(n.protein)}</td>
                <td className={td}>{c.num(n.carbs)}</td>
                <td className={td}>{c.num(n.fat)}</td>
                <td className={td}>{c.num((n.kcal / Math.max(1, day.targetKcal)) * 100)}%</td>
              </tr>
            )
          })}
          <tr>
            <td className={td + ' font-bold'} colSpan={2}>{c.t('common.total')}</td>
            <td className={td + ' font-bold'}>{c.num(tot.kcal)}</td>
            <td className={td + ' font-bold'}>{c.num(tot.protein)}</td>
            <td className={td + ' font-bold'}>{c.num(tot.carbs)}</td>
            <td className={td + ' font-bold'}>{c.num(tot.fat)}</td>
            <td className={td + ' font-bold'}>{c.num((tot.kcal / Math.max(1, day.targetKcal)) * 100)}%</td>
          </tr>
        </tbody>
      </table>
    </div>
  )
}

export function DayPlanReport({ c, day, title }: { c: RCtx; day: DayPlan; title: string }) {
  return (
    <ReportShell c={c} title={title} subtitle={`${c.date(day.date, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} · ${day.training ? c.t('plan.trainingDay') : c.t('plan.restDay')}`}>
      <div data-pdf-block className="mb-4"><Totals c={c} n={dayNutrients(day)} target={{ kcal: day.targetKcal, protein: day.targetProtein }} /></div>
      <DayTable c={c} day={day} />
      {day.meals.flatMap((m) => m.items.filter((it) => it.kind === 'recipe').map((it) => ({ m, it }))).map(({ m, it }, i) => {
        const r = getRecipe(it.refId)
        if (!r) return null
        return (
          <div key={i} data-pdf-block className="mb-3 rounded-lg border border-slate-200 p-3">
            <div className="text-[12px] font-semibold">{c.t(`slot.${m.slot}` as TKey)}: {r.emoji} {c.tr(r.name)} × {c.num(it.amount, 2)}{it.adapt ? ` · ${c.t('adapt.badge', { goal: c.t(`goal.${it.adapt}` as TKey) })}` : ''}</div>
            <div className="mt-1 text-[11px] text-slate-600">{effectiveIngredients(r, it.subs, it.adapt).map((ing) => `${c.tr(getFood(ing.foodId)?.name)} ${c.num((ing.grams / r.servings) * it.amount)}${c.t('unit.g_short')}`).join(' · ')}</div>
            <ol className="mt-1 list-decimal ps-5 text-[11px] text-slate-700">{r.steps.map((s, j) => <li key={j}>{c.tr(s)}</li>)}</ol>
          </div>
        )
      })}
    </ReportShell>
  )
}

export function PlanReport({ c, plan }: { c: RCtx; plan: MealPlan }) {
  const totals = plan.days.map(dayNutrients)
  const avg = scaleNutrients(sumNutrients(totals), 1 / Math.max(1, totals.length))
  return (
    <ReportShell c={c} title={plan.name} subtitle={`${c.date(plan.startDate)} – ${c.date(plan.days[plan.days.length - 1]?.date ?? plan.startDate)} · ${c.t('plan.days', { n: plan.length })}`}>
      <div data-pdf-block className="mb-4">
        <div className="mb-1 text-[12px] font-semibold">{c.t('plan.dailyAverage')}</div>
        <Totals c={c} n={avg} />
      </div>
      <div data-pdf-block className="mb-4">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={th}>{c.t('common.date')}</th>
              <th className={th}>{c.t('plan.type')}</th>
              <th className={th}>{c.t('unit.kcal')}</th>
              <th className={th}>{c.t('macro.protein')}</th>
              <th className={th}>{c.t('macro.carbs')}</th>
              <th className={th}>{c.t('macro.fat')}</th>
            </tr>
          </thead>
          <tbody>
            {plan.days.map((d, i) => (
              <tr key={d.date}>
                <td className={td}>{c.date(d.date, { weekday: 'short', month: 'short', day: 'numeric' })}</td>
                <td className={td}>{d.training ? c.t('plan.trainingDay') : c.t('plan.restDay')}</td>
                <td className={td}>{c.num(totals[i].kcal)} / {c.num(d.targetKcal)}</td>
                <td className={td}>{c.num(totals[i].protein)} / {c.num(d.targetProtein)}</td>
                <td className={td}>{c.num(totals[i].carbs)}</td>
                <td className={td}>{c.num(totals[i].fat)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {plan.days.map((d) => (
        <div key={d.date}>
          <div data-pdf-block className="mb-1 mt-3 text-[13px] font-bold text-emerald-700">
            {c.date(d.date, { weekday: 'long', month: 'long', day: 'numeric' })} · {d.training ? c.t('plan.trainingDay') : c.t('plan.restDay')}
          </div>
          <DayTable c={c} day={d} />
        </div>
      ))}
    </ReportShell>
  )
}

export function RecipeReport({ c, recipe, servings, subs, adapt }: { c: RCtx; recipe: RecipeWithWeight; servings: number; subs: Subs; adapt?: FitnessGoal | null }) {
  const per = recipePerServing(recipe, subs, adapt)
  const factor = servings / recipe.servings
  return (
    <ReportShell c={c} title={`${recipe.emoji} ${c.tr(recipe.name)}`} subtitle={adapt ? `${c.tr(recipe.description)} · ${c.t('adapt.badge', { goal: c.t(`goal.${adapt}` as TKey) })}` : c.tr(recipe.description)}>
      <div data-pdf-block className="mb-3 flex gap-4 text-[11px] text-slate-600">
        <span>{c.t('recipes.prep')}: {c.num(recipe.prepMin)} {c.t('unit.min')}</span>
        <span>{c.t('recipes.cook')}: {c.num(recipe.cookMin)} {c.t('unit.min')}</span>
        <span>{c.t('recipes.servings')}: {c.num(servings)}</span>
        <span>{c.t('recipes.portion')}: {c.tr(recipe.portion)}</span>
      </div>
      <div data-pdf-block className="mb-4">
        <div className="mb-1 text-[12px] font-semibold">{c.t('recipes.perServing')}</div>
        <Totals c={c} n={per} />
      </div>
      <div data-pdf-block className="mb-4">
        <div className="mb-1 text-[13px] font-semibold">{c.t('recipes.ingredients')}</div>
        <table className="w-full border-collapse">
          <tbody>
            {effectiveIngredients(recipe, subs, adapt).map((ing) => (
              <tr key={ing.originalId}>
                <td className={td}>{c.tr(getFood(ing.foodId)?.name)}{ing.substituted ? ` (${c.t('recipes.substituted')})` : ''}</td>
                <td className={td + ' text-end'}>{c.num(ing.grams * factor, ing.grams * factor < 10 ? 1 : 0)} {c.t('unit.g_short')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div data-pdf-block>
        <div className="mb-1 text-[13px] font-semibold">{c.t('recipes.instructions')}</div>
        <ol className="list-decimal space-y-1 ps-5 text-[12px]">{recipe.steps.map((s, i) => <li key={i}>{c.tr(s)}</li>)}</ol>
      </div>
    </ReportShell>
  )
}

export function GroceryReport({ c, title, groups, checked, extra }: { c: RCtx; title: string; groups: [string, GroceryLine[]][]; checked: Record<string, boolean>; extra?: string[] }) {
  return (
    <ReportShell c={c} title={title}>
      {groups.map(([cat, lines]) => (
        <div key={cat} data-pdf-block className="mb-3">
          <div className="mb-1 text-[13px] font-semibold text-emerald-700">{c.t(`grocery.${cat}` as TKey)}</div>
          <div className="grid grid-cols-2 gap-x-6">
            {lines.map((l) => (
              <div key={l.key} className="flex items-center gap-2 border-b border-slate-100 py-1 text-[11px]">
                <span className="inline-block h-3 w-3 rounded border border-slate-400 text-center text-[9px] leading-3">{checked[l.key] ? '✓' : ''}</span>
                <span className="flex-1">{c.tr(getFood(l.foodId)?.name)}</span>
                <span className="text-slate-600">{l.grams >= 1000 ? `${c.num(l.grams / 1000, 2)} ${c.t('unit.kg')}` : `${c.num(l.grams)} ${c.t('unit.g_short')}`}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
      {extra && extra.length > 0 && (
        <div data-pdf-block className="mb-3">
          <div className="mb-1 text-[13px] font-semibold text-emerald-700">{c.t('grocery.supplements')}</div>
          {extra.map((e) => <div key={e} className="border-b border-slate-100 py-1 text-[11px]">☐ {e}</div>)}
        </div>
      )}
    </ReportShell>
  )
}

export function NutritionReport({ c, title, subtitle, totals, target, rows, days }: { c: RCtx; title: string; subtitle: string; totals: Nutrients; target: { kcal: number; protein: number }; rows: MicroRow[]; days: number }) {
  return (
    <ReportShell c={c} title={title} subtitle={subtitle}>
      <div data-pdf-block className="mb-4"><Totals c={c} n={totals} target={target} /></div>
      <div data-pdf-block>
        <div className="mb-1 text-[13px] font-semibold">{c.t('vit.title')} ({c.t('vit.daysAnalysed', { n: days })})</div>
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={th}>{c.t('vit.nutrient')}</th>
              <th className={th}>{c.t('vit.intake')}</th>
              <th className={th}>{c.t('vit.reference')}</th>
              <th className={th}>{c.t('vit.ul')}</th>
              <th className={th}>%</th>
              <th className={th}>{c.t('vit.status')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key}>
                <td className={td}>{c.t(`micro.${r.key}` as TKey)}</td>
                <td className={td}>{c.num(r.intake, 1)} {MICRO_UNITS[r.key]}</td>
                <td className={td}>{c.num(r.rda, 1)}</td>
                <td className={td}>{r.ul ? c.num(r.ul) : '—'}</td>
                <td className={td}>{c.num(r.pct)}%</td>
                <td className={td}>{c.t(`vit.status_${r.status}` as TKey)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div data-pdf-block className="mt-3 text-[10px] text-slate-500">{c.t('vit.uncertainty')}</div>
    </ReportShell>
  )
}

export function SupplementReport({ c, items, logs }: { c: RCtx; items: SupplementScheduleItem[]; logs: SupplementLog[] }) {
  return (
    <ReportShell c={c} title={c.t('supp.scheduleTitle')}>
      <div data-pdf-block>
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={th}>{c.t('supp.supplement')}</th>
              <th className={th}>{c.t('supp.brand')}</th>
              <th className={th}>{c.t('supp.dose')}</th>
              <th className={th}>{c.t('supp.times')}</th>
              <th className={th}>{c.t('supp.days')}</th>
              <th className={th}>{c.t('supp.adherence')}</th>
            </tr>
          </thead>
          <tbody>
            {items.filter((s) => s.active).map((s) => {
              const ls = logs.filter((l) => l.scheduleId === s.id)
              const taken = ls.filter((l) => l.taken).length
              return (
                <tr key={s.id}>
                  <td className={td}>{c.tr(SUPPLEMENT_MAP[s.supplementId]?.name)}</td>
                  <td className={td}>{s.brand || '—'}</td>
                  <td className={td}>{s.dose}</td>
                  <td className={td}>{s.times.join(', ')}</td>
                  <td className={td}>{c.t(`supp.days_${s.days}` as TKey)}</td>
                  <td className={td}>{ls.length ? `${c.num((taken / ls.length) * 100)}%` : '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {items.filter((s) => s.active).map((s) => {
        const sup = SUPPLEMENT_MAP[s.supplementId]
        if (!sup) return null
        return (
          <div key={s.id} data-pdf-block className="mt-3 rounded-lg border border-slate-200 p-3 text-[11px]">
            <div className="font-semibold">{sup.emoji} {c.tr(sup.name)}</div>
            <div className="mt-1"><b>{c.t('supp.timing')}:</b> {c.tr(sup.timing)}</div>
            <div className="mt-1"><b>{c.t('supp.warnings')}:</b> {c.tr(sup.warnings)}</div>
          </div>
        )
      })}
    </ReportShell>
  )
}

export function ProgressReport({ c, title, subtitle, entries, workouts, summary }: { c: RCtx; title: string; subtitle: string; entries: ProgressEntry[]; workouts: WorkoutLog[]; summary: [string, string][] }) {
  return (
    <ReportShell c={c} title={title} subtitle={subtitle}>
      <div data-pdf-block className="mb-4 grid grid-cols-3 gap-2">
        {summary.map(([k, v]) => (
          <div key={k} className="rounded-lg bg-emerald-50 p-2">
            <div className="text-[10px] text-slate-500">{k}</div>
            <div className="text-[12px] font-semibold">{v}</div>
          </div>
        ))}
      </div>
      <div data-pdf-block className="mb-4">
        <div className="mb-1 text-[13px] font-semibold">{c.t('progress.entries')}</div>
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={th}>{c.t('common.date')}</th>
              <th className={th}>{c.t('progress.weight')}</th>
              <th className={th}>{c.t('progress.waist')}</th>
              <th className={th}>{c.t('progress.hips')}</th>
              <th className={th}>{c.t('progress.bodyFat')}</th>
              <th className={th}>{c.t('progress.notes')}</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e) => (
              <tr key={e.id}>
                <td className={td}>{c.date(e.date)}</td>
                <td className={td}>{e.weightKg ? `${c.num(e.weightKg, 1)} ${c.t('unit.kg')}` : '—'}</td>
                <td className={td}>{e.waistCm ? c.num(e.waistCm, 1) : '—'}</td>
                <td className={td}>{e.hipsCm ? c.num(e.hipsCm, 1) : '—'}</td>
                <td className={td}>{e.bodyFatPct ? `${c.num(e.bodyFatPct, 1)}%` : '—'}</td>
                <td className={td}>{e.notes ?? ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div data-pdf-block>
        <div className="mb-1 text-[13px] font-semibold">{c.t('workouts.title')}</div>
        <table className="w-full border-collapse">
          <tbody>
            {workouts.map((w) => (
              <tr key={w.id}>
                <td className={td}>{c.date(w.date)}</td>
                <td className={td}>{c.t(`workoutType.${w.type}` as TKey)}</td>
                <td className={td}>{c.num(w.durationMin)} {c.t('unit.min')}</td>
                <td className={td}>{c.t(`intensity.${w.intensity}` as TKey)}</td>
                <td className={td}>{w.performance ?? ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ReportShell>
  )
}

