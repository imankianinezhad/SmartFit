import { useMemo, useState } from 'react'
import { Flame, Beef, Info, SlidersHorizontal, RotateCcw, Droplets, Wheat } from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'
import type { TKey } from '@/i18n/en'
import { useProfile, useStore, useTargets } from '@/store/AppStore'
import { Button, Card, CardBody, CardHeader, Field, Input, Notice, PageHeader, ProgressBar, Stat } from '@/components/ui'
import { useToast } from '@/components/Toast'
import { ACTIVITY_FACTORS, GOAL_ADJUST, PROTEIN_RANGES, proteinDistribution } from '@/engine/nutrition'
import { entryNutrients } from '@/engine/micronutrients'
import { today } from '@/lib/utils'
import { MACRO_COLORS } from '@/components/nutrition'

import { WarningsList } from '@/components/WarningsList'

export default function CalculatorPage() {
  const { t, num } = useI18n()
  const p = useProfile()
  const tg = useTargets()
  const { data, update } = useStore()
  const toast = useToast()
  const [ov, setOv] = useState({ calories: p.overrides.calories ?? '', proteinG: p.overrides.proteinG ?? '', carbsG: p.overrides.carbsG ?? '', fatG: p.overrides.fatG ?? '' })

  const todayLog = useMemo(() => data.foodLog.filter((e) => e.date === today()), [data.foodLog])
  const consumed = useMemo(() => todayLog.reduce((s, e) => s + entryNutrients(e).protein, 0), [todayLog])
  const dist = proteinDistribution(tg.proteinG).map((d) => ({ ...d, eaten: todayLog.filter((e) => d.slots.includes(e.slot)).reduce((s, e) => s + entryNutrients(e).protein, 0) }))

  const saveOv = () => {
    const toNum = (v: string | number) => (v === '' || Number(v) <= 0 ? null : Number(v))
    const o = { calories: toNum(ov.calories), proteinG: toNum(ov.proteinG), carbsG: toNum(ov.carbsG), fatG: toNum(ov.fatG) }
    if (o.calories !== null && (o.calories < 1000 || o.calories > 6000)) return toast(t('calc.errCalories'), 'error')
    update(['profile'], (d) => ({ ...d, profile: { ...d.profile!, overrides: o } }))
    toast(t('calc.saved'))
  }
  const resetOv = () => {
    setOv({ calories: '', proteinG: '', carbsG: '', fatG: '' })
    update(['profile'], (d) => ({ ...d, profile: { ...d.profile!, overrides: {} } }))
    toast(t('calc.reset'))
  }

  const macroKcal = tg.proteinG * 4 + tg.carbsG * 4 + tg.fatG * 9
  const [lo, hi] = PROTEIN_RANGES[p.goal]
  return (
    <div className="space-y-4">
      <PageHeader title={t('calc.title')} subtitle={t('calc.subtitle')} />
      <WarningsList />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader icon={<Flame className="h-5 w-5" />} title={t('calc.energy')} subtitle={t('calc.energySub')} />
          <CardBody>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label={t('calc.bmr')} value={num(tg.bmr)} unit={t('unit.kcal')} />
              <Stat label={t('calc.tdee')} value={num(tg.tdee)} unit={t('unit.kcal')} sub={`× ${num(tg.activityFactor, 3)}`} />
              <Stat label={t('calc.target')} value={num(tg.calories)} unit={t('unit.kcal')} color={MACRO_COLORS.kcal} sub={tg.overridden.calories ? t('calc.custom') : `${tg.goalAdjustPct > 0 ? '+' : ''}${num(tg.goalAdjustPct)}%`} />
              <Stat label={t('calc.bmi')} value={num(tg.bmi, 1)} sub={t(tg.bmi < 18.5 ? 'bmi.under' : tg.bmi < 25 ? 'bmi.normal' : tg.bmi < 30 ? 'bmi.over' : 'bmi.obese')} />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label={t('macro.protein')} value={num(tg.proteinG)} unit={t('unit.g_short')} color={MACRO_COLORS.protein} sub={`${num((tg.proteinG * 4 * 100) / tg.calories)}%`} />
              <Stat label={t('macro.carbs')} value={num(tg.carbsG)} unit={t('unit.g_short')} color={MACRO_COLORS.carbs} sub={`${num((tg.carbsG * 4 * 100) / tg.calories)}%`} />
              <Stat label={t('macro.fat')} value={num(tg.fatG)} unit={t('unit.g_short')} color={MACRO_COLORS.fat} sub={`${num((tg.fatG * 9 * 100) / tg.calories)}%`} />
              <Stat label={t('macro.fiber')} value={num(tg.fiberG)} unit={t('unit.g_short')} color={MACRO_COLORS.fiber} sub={t('calc.fiberRule')} />
            </div>
            <div className="mt-3 flex items-center gap-2 rounded-xl bg-sky-50 p-3 text-sm text-sky-900 dark:bg-sky-950/40 dark:text-sky-100">
              <Droplets className="h-4 w-4 shrink-0" />
              {t('calc.water', { n: num(tg.waterMl) })}
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader icon={<Info className="h-5 w-5" />} title={t('calc.assumptions')} />
          <CardBody className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
            <p><b>{t('calc.bmr')}:</b> {t('calc.aBmr')}</p>
            <p className="rounded-lg bg-slate-50 p-2 font-mono text-xs ltr-nums dark:bg-slate-800">
              {p.sex === 'male' ? '10×W + 6.25×H − 5×A + 5' : '10×W + 6.25×H − 5×A − 161'} = {Math.round(tg.bmr)}
            </p>
            <p><b>{t('calc.tdee')}:</b> {t('calc.aTdee', { f: String(ACTIVITY_FACTORS[p.activity]) })}</p>
            <p><b>{t('calc.target')}:</b> {t('calc.aGoal', { pct: String(Math.round(GOAL_ADJUST[p.goal] * 100)) })}</p>
            <p><b>{t('macro.fat')}:</b> {t('calc.aFat')}</p>
            <p><b>{t('macro.carbs')}:</b> {t('calc.aCarbs')}</p>
            <p><b>{t('macro.fiber')}:</b> {t('calc.aFiber')}</p>
            <p><b>{t('profile.water')}:</b> {t('calc.aWater')}</p>
            <p className="text-xs text-slate-500">{t('calc.aLimits')}</p>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader icon={<Beef className="h-5 w-5" />} title={t('calc.protein')} subtitle={t('calc.proteinSub')} />
        <CardBody>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="space-y-3">
              <Stat label={t('calc.proteinTarget')} value={num(tg.proteinG)} unit={t('unit.g_short')} color={MACRO_COLORS.protein} sub={t('calc.perKg', { n: num(tg.proteinPerKg, 2), w: num(tg.proteinRefWeight, 1) })} />
              <Stat label={t('calc.proteinRange')} value={`${num(tg.proteinRange[0])}–${num(tg.proteinRange[1])}`} unit={t('unit.g_short')} sub={`${num(lo, 1)}–${num(hi, 1)} ${t('unit.g_short')}/${t('unit.kg')}`} />
              <Stat label={t('calc.perMeal')} value={`${num(tg.proteinPerMeal[0])}–${num(tg.proteinPerMeal[1])}`} unit={t('unit.g_short')} sub={t('calc.perMealRule')} />
            </div>
            <div className="space-y-3 lg:col-span-2">
              <div>
                <div className="mb-1 flex justify-between text-sm"><span>{t('calc.consumedToday')}</span><span className="tabular-nums">{num(consumed)} / {num(tg.proteinG)} {t('unit.g_short')}</span></div>
                <ProgressBar value={consumed} max={tg.proteinG} color="bg-indigo-500" />
                <div className="mt-1 text-xs text-slate-500">{t('calc.remaining')}: {num(Math.max(0, tg.proteinG - consumed))} {t('unit.g_short')}</div>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {dist.map((d) => (
                  <div key={d.key} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                    <div className="flex justify-between text-sm"><span className="font-medium">{t(`calc.dist_${d.key}` as TKey)}</span><span className="tabular-nums text-slate-500">{num(d.eaten)} / {num(d.grams)} {t('unit.g_short')}</span></div>
                    <ProgressBar value={d.eaten} max={d.grams} color="bg-indigo-500" className="mt-2" />
                    <div className="mt-1 text-xs text-slate-500">{num(d.pct * 100)}% {t('calc.ofDaily')}</div>
                  </div>
                ))}
              </div>
              <Notice tone="blue" icon={<Info className="h-4 w-4" />}>{t(`calc.proteinWhy_${p.goal}` as TKey, { lo: num(lo, 1), hi: num(hi, 1), rt: num(p.resistanceDaysPerWeek) })} {tg.bmi >= 30 && t('calc.proteinRefWeight')}</Notice>
            </div>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader icon={<SlidersHorizontal className="h-5 w-5" />} title={t('calc.customize')} subtitle={t('calc.customizeSub')} />
        <CardBody>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <Field label={`${t('macro.calories')} (${t('unit.kcal')})`} htmlFor="ov-cal" hint={`${t('calc.calculated')}: ${num(tg.calculatedCalories)}`}><Input id="ov-cal" type="number" value={ov.calories} onChange={(e) => setOv({ ...ov, calories: e.target.value })} placeholder={String(tg.calculatedCalories)} /></Field>
            <Field label={`${t('macro.protein')} (${t('unit.g_short')})`} htmlFor="ov-p"><Input id="ov-p" type="number" value={ov.proteinG} onChange={(e) => setOv({ ...ov, proteinG: e.target.value })} placeholder={t('calc.auto')} /></Field>
            <Field label={`${t('macro.carbs')} (${t('unit.g_short')})`} htmlFor="ov-c"><Input id="ov-c" type="number" value={ov.carbsG} onChange={(e) => setOv({ ...ov, carbsG: e.target.value })} placeholder={t('calc.auto')} /></Field>
            <Field label={`${t('macro.fat')} (${t('unit.g_short')})`} htmlFor="ov-f"><Input id="ov-f" type="number" value={ov.fatG} onChange={(e) => setOv({ ...ov, fatG: e.target.value })} placeholder={t('calc.auto')} /></Field>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button onClick={saveOv}><Wheat className="h-4 w-4" />{t('calc.apply')}</Button>
            <Button variant="outline" onClick={resetOv}><RotateCcw className="h-4 w-4" />{t('calc.resetBtn')}</Button>
            <span className="text-xs text-slate-500">{t('calc.macroSum', { n: num(macroKcal), t: num(tg.calories) })}</span>
          </div>
        </CardBody>
      </Card>
    </div>
  )
}
