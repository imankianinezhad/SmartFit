import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Droplets, Pill, CalendarDays, TrendingDown, Plus, ChevronRight, Dumbbell, Moon, CheckCircle2, Circle, Sparkles, Target } from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'
import type { TKey } from '@/i18n/en'
import { useProfile, useStore, useTargets } from '@/store/AppStore'
import { Button, Card, CardBody, CardHeader, EmptyState, ProgressBar, Ring } from '@/components/ui'
import { MACRO_COLORS, RecipeImage } from '@/components/nutrition'
import { entryNutrients } from '@/engine/micronutrients'
import { sumNutrients } from '@/engine/nutrition'
import { isTrainingDay, mealNutrients } from '@/engine/planner'
import { getFood, getRecipe } from '@/engine/foods'
import { SUPPLEMENT_MAP } from '@/data/supplements'
import { addDays, today, uid } from '@/lib/utils'
import { useTheme } from '@/components/Theme'
import { WarningsList } from '@/components/WarningsList'

export default function Dashboard() {
  const { t, tr, num, date: fmtDate } = useI18n()
  const profile = useProfile()
  const { data, update } = useStore()
  const { dark } = useTheme()
  const d = today()
  const td = isTrainingDay(d, profile, data.workouts)
  const tg = useTargets(profile.exerciseDaysPerWeek > 0 && profile.exerciseDaysPerWeek < 7 ? td.training : undefined)
  const entries = data.foodLog.filter((e) => e.date === d)
  const totals = useMemo(() => sumNutrients(entries.map(entryNutrients)), [entries])
  const water = data.water.filter((w) => w.date === d).reduce((s, w) => s + w.ml, 0)
  const plan = data.plans.find((p) => p.id === data.activePlanId)
  const planDay = plan?.days.find((x) => x.date === d)
  const supps = data.supplements.filter((s) => s.active && (s.days === 'daily' || (s.days === 'training') === td.training))
  const suppDoses = supps.flatMap((s) => s.times.map((time) => ({ s, time, taken: data.supplementLogs.some((l) => l.scheduleId === s.id && l.date === d && l.time === time && l.taken) })))
  const weights = useMemo(() => [...data.progress].filter((p) => p.weightKg && p.date >= addDays(d, -27)).sort((a, b) => a.date.localeCompare(b.date)).map((p) => ({ date: fmtDate(p.date, { month: 'short', day: 'numeric' }), w: p.weightKg })), [data.progress, d, fmtDate])
  const weekWorkouts = data.workouts.filter((w) => w.date > addDays(d, -7)).length
  const remaining = tg.calories - totals.kcal
  const startW = [...data.progress].sort((a, b) => a.date.localeCompare(b.date)).find((p) => p.weightKg)?.weightKg ?? profile.weightKg
  const goalPct = startW === profile.targetWeightKg ? 100 : Math.max(0, Math.min(100, ((startW - profile.weightKg) / (startW - profile.targetWeightKg)) * 100))
  const hour = new Date().getHours()
  const greet = hour < 12 ? 'dash.morning' : hour < 18 ? 'dash.afternoon' : 'dash.evening'

  const macros: [TKey, number, number, string, string][] = [
    ['macro.protein', totals.protein, tg.proteinG, 'bg-indigo-500', MACRO_COLORS.protein],
    ['macro.carbs', totals.carbs, tg.carbsG, 'bg-amber-500', MACRO_COLORS.carbs],
    ['macro.fat', totals.fat, tg.fatG, 'bg-pink-500', MACRO_COLORS.fat],
    ['macro.fiber', totals.fiber, tg.fiberG, 'bg-lime-500', MACRO_COLORS.fiber],
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500">{fmtDate(d, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{t(greet as TKey)}{profile.name ? `${t('common.comma')} ${profile.name}` : ''} 👋</h1>
        </div>
        <div className="flex gap-2">
          <Link to="/log"><Button><Plus className="h-4 w-4" />{t('dash.logFood')}</Button></Link>
          <Link to="/planner"><Button variant="outline"><Sparkles className="h-4 w-4" />{t('dash.planMeals')}</Button></Link>
        </div>
      </div>
      <WarningsList />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardBody className="grid grid-cols-1 items-center gap-6 pt-5 sm:grid-cols-[auto_1fr]">
            <div className="mx-auto">
              <Ring value={totals.kcal} max={tg.calories} size={170} stroke={14}>
                <div>
                  <div className="text-3xl font-bold tabular-nums" data-testid="kcal-consumed">{num(totals.kcal)}</div>
                  <div className="text-xs text-slate-500">/ {num(tg.calories)} {t('unit.kcal')}</div>
                  <div className={`mt-1 text-xs font-medium ${remaining < 0 ? 'text-rose-500' : 'text-brand-600'}`}>{remaining < 0 ? t('dash.over', { n: num(-remaining) }) : t('dash.left', { n: num(remaining) })}</div>
                </div>
              </Ring>
            </div>
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 dark:bg-slate-800">{td.training ? <Dumbbell className="h-3.5 w-3.5 text-indigo-500" /> : <Moon className="h-3.5 w-3.5" />}{td.training ? t('plan.trainingDay') : t('plan.restDay')}</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 dark:bg-slate-800"><Target className="h-3.5 w-3.5" />{t(`goal.${profile.goal}` as TKey)}</span>
              </div>
              {macros.map(([k, v, max, c, hex]) => (
                <div key={k}>
                  <div className="mb-1 flex justify-between text-sm"><span>{t(k)}</span><span className="tabular-nums"><b style={{ color: hex }}>{num(v)}</b> / {num(max)} {t('unit.g_short')}</span></div>
                  <ProgressBar value={v} max={max} color={c} />
                </div>
              ))}
            </div>
          </CardBody>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader icon={<Droplets className="h-5 w-5" />} title={t('log.water')} subtitle={`${num(water)} / ${num(tg.waterMl)} ${t('unit.ml')}`} />
            <CardBody>
              <ProgressBar value={water} max={tg.waterMl} color="bg-sky-500" />
              <div className="mt-3 flex gap-2">{[250, 500].map((ml) => <Button key={ml} size="sm" variant="outline" className="flex-1" onClick={() => update(['water'], (x) => ({ ...x, water: [...x.water, { id: uid(), date: d, ml }] }))} data-testid={`water-${ml}`}>+{num(ml)} {t('unit.ml')}</Button>)}</div>
            </CardBody>
          </Card>
          <Card>
            <CardHeader icon={<Pill className="h-5 w-5" />} title={t('dash.supplements')} subtitle={suppDoses.length ? t('dash.suppTaken', { a: num(suppDoses.filter((x) => x.taken).length), b: num(suppDoses.length) }) : undefined} action={<Link to="/supplements" className="text-xs text-brand-600">{t('common.all')}</Link>} />
            <CardBody>
              {suppDoses.length ? (
                <ul className="space-y-1.5 text-sm">
                  {suppDoses.slice(0, 5).map(({ s, time, taken }) => (
                    <li key={s.id + time} className="flex items-center gap-2">
                      {taken ? <CheckCircle2 className="h-4 w-4 text-brand-600" /> : <Circle className="h-4 w-4 text-slate-300" />}
                      <span className={taken ? 'text-slate-400 line-through' : ''}>{tr(SUPPLEMENT_MAP[s.supplementId]?.name)}</span>
                      <span className="ms-auto text-xs text-slate-500 ltr-nums">{time}</span>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-sm text-slate-500">{t('dash.noSupps')}</p>}
            </CardBody>
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader icon={<CalendarDays className="h-5 w-5" />} title={t('dash.schedule')} subtitle={plan ? plan.name : t('dash.noPlan')} action={<Link to={plan ? `/planner/${plan.id}` : '/planner'} className="inline-flex items-center text-xs text-brand-600">{t('common.open')}<ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" /></Link>} />
          <CardBody>
            {planDay ? (
              <ol className="relative space-y-3 border-s border-slate-200 ps-5 dark:border-slate-700">
                {planDay.meals.map((m) => {
                  const n = mealNutrients(m)
                  const first = m.items[0]
                  const r = first?.kind === 'recipe' ? getRecipe(first.refId) : undefined
                  const eaten = entries.some((e) => e.slot === m.slot)
                  return (
                    <li key={m.slot} className="relative">
                      <span className={`absolute -start-[27px] top-2 h-3 w-3 rounded-full border-2 border-white dark:border-slate-900 ${eaten ? 'bg-brand-500' : 'bg-slate-300 dark:bg-slate-600'}`} />
                      <div className="flex items-center gap-3">
                        {r ? <RecipeImage recipe={r} size="sm" className="h-10 w-10 shrink-0 rounded-lg" /> : <div className="h-10 w-10 shrink-0 rounded-lg bg-slate-100 dark:bg-slate-800" />}
                        <div className="min-w-0 flex-1">
                          <div className="text-xs text-slate-500"><span className="ltr-nums">{m.time}</span> · {t(`slot.${m.slot}` as TKey)}</div>
                          <div className="truncate text-sm font-medium">{m.items.map((it) => (it.kind === 'recipe' ? tr(getRecipe(it.refId)?.name) : tr(getFood(it.refId)?.name))).join(' + ') || '—'}</div>
                        </div>
                        <div className="text-end text-xs tabular-nums text-slate-500">{num(n.kcal)} {t('unit.kcal')}<br />{t('macro.p')} {num(n.protein)}</div>
                      </div>
                    </li>
                  )
                })}
              </ol>
            ) : (
              <EmptyState icon={<CalendarDays className="h-6 w-6" />} title={t('dash.noPlanToday')} text={t('dash.noPlanTodayText')} action={<Link to="/planner"><Button size="sm"><Sparkles className="h-4 w-4" />{t('plan.generate')}</Button></Link>} />
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader icon={<TrendingDown className="h-5 w-5" />} title={t('dash.weightTrend')} action={<Link to="/progress" className="text-xs text-brand-600">{t('common.open')}</Link>} />
          <CardBody>
            {weights.length > 1 ? (
              <div className="h-36" dir="ltr">
                <ResponsiveContainer>
                  <AreaChart data={weights} margin={{ left: -24, right: 4, top: 4 }}>
                    <defs><linearGradient id="wg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#10b981" stopOpacity={0.35} /><stop offset="1" stopColor="#10b981" stopOpacity={0} /></linearGradient></defs>
                    <XAxis dataKey="date" hide />
                    <YAxis domain={['dataMin - 0.5', 'dataMax + 0.5']} fontSize={10} stroke={dark ? '#64748b' : '#94a3b8'} />
                    <Tooltip contentStyle={{ background: dark ? '#0f172a' : '#fff', borderRadius: 12, border: '1px solid #e2e8f0' }} />
                    <Area type="monotone" dataKey="w" name="kg" stroke="#10b981" strokeWidth={2.5} fill="url(#wg)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : <p className="text-sm text-slate-500">{t('progress.noDataText')}</p>}
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-slate-500">{t('progress.goal')}</span><span className="tabular-nums">{num(profile.weightKg, 1)} → {num(profile.targetWeightKg, 1)} {t('unit.kg')}</span></div>
              <ProgressBar value={goalPct} max={100} />
              <div className="flex justify-between"><span className="text-slate-500">{t('dash.workoutsWeek')}</span><b className="tabular-nums">{num(weekWorkouts)} / {num(profile.exerciseDaysPerWeek)}</b></div>
              <p className="text-xs text-slate-500">{t('dash.notOnlyWeight')}</p>
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  )
}
