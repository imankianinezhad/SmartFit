import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Dumbbell, Plus, Trash2, Pencil, Timer, Droplets, Utensils, Moon, Flame } from 'lucide-react'
import type { WorkoutLog, WorkoutType } from '@/types'
import { useI18n } from '@/i18n/I18nProvider'
import type { TKey } from '@/i18n/en'
import { useProfile, useStore } from '@/store/AppStore'
import { Badge, Button, Card, CardBody, CardHeader, Chip, EmptyState, Field, Input, Modal, PageHeader, Select, Textarea } from '@/components/ui'
import { computeTargets, sumNutrients, workoutGuidance, workoutKcal } from '@/engine/nutrition'
import { entryNutrients } from '@/engine/micronutrients'
import { addDays, avg, nowTime, today, uid } from '@/lib/utils'
import { useToast } from '@/components/Toast'
import { MACRO_COLORS } from '@/components/nutrition'
import { useTheme } from '@/components/Theme'
import { isGym } from '@/backend/gym'

const TYPES: WorkoutType[] = ['strength', 'cardio', 'hiit', 'mixed', 'sports', 'yoga']
const MUSCLES = ['chest', 'back', 'shoulders', 'arms', 'legs', 'glutes', 'core', 'full_body']

function WorkoutForm({ initial, onClose }: { initial?: WorkoutLog; onClose: () => void }) {
  const { t } = useI18n()
  const { update } = useStore()
  const profile = useProfile()
  const toast = useToast()
  const [v, setV] = useState<WorkoutLog>(initial ?? { id: uid(), date: today(), time: profile.workoutTime || nowTime(), type: profile.workoutType === 'none' ? 'strength' : profile.workoutType, durationMin: profile.workoutMinutes || 60, intensity: 'moderate', muscles: [], performance: '' })
  const save = () => {
    if (!v.date || v.durationMin <= 0 || v.durationMin > 600) return toast(t('workouts.err'), 'error')
    update(['workouts'], (d) => ({ ...d, workouts: d.workouts.some((w) => w.id === v.id) ? d.workouts.map((w) => (w.id === v.id ? v : w)) : [...d.workouts, v] }))
    toast(t('workouts.saved'))
    onClose()
  }
  return (
    <Modal open onClose={onClose} title={initial ? t('workouts.edit') : t('workouts.log')} footer={<><Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button><Button onClick={save} data-testid="save-workout">{t('common.save')}</Button></>}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label={t('common.date')} htmlFor="w-date"><Input id="w-date" type="date" value={v.date} onChange={(e) => setV({ ...v, date: e.target.value })} /></Field>
        <Field label={t('workouts.time')} htmlFor="w-time"><Input id="w-time" type="time" value={v.time} onChange={(e) => setV({ ...v, time: e.target.value })} /></Field>
        <Field label={t('profile.workoutType')} htmlFor="w-type"><Select id="w-type" value={v.type} onChange={(e) => setV({ ...v, type: e.target.value as WorkoutType })}>{TYPES.map((x) => <option key={x} value={x}>{t(`workoutType.${x}` as TKey)}</option>)}</Select></Field>
        <Field label={`${t('workouts.duration')} (${t('unit.min')})`} htmlFor="w-dur"><Input id="w-dur" type="number" value={v.durationMin} onChange={(e) => setV({ ...v, durationMin: Number(e.target.value) })} /></Field>
        <Field label={t('workouts.intensity')} htmlFor="w-int" className="sm:col-span-2">
          <div className="flex gap-2">{(['low', 'moderate', 'high'] as const).map((i) => <Chip key={i} active={v.intensity === i} onClick={() => setV({ ...v, intensity: i })}>{t(`intensity.${i}` as TKey)}</Chip>)}</div>
        </Field>
        <Field label={t('workouts.muscles')} htmlFor="w-m" className="sm:col-span-2">
          <div className="flex flex-wrap gap-2">{MUSCLES.map((m) => <Chip key={m} active={v.muscles.includes(m)} onClick={() => setV({ ...v, muscles: v.muscles.includes(m) ? v.muscles.filter((x) => x !== m) : [...v.muscles, m] })}>{t(`muscle.${m}` as TKey)}</Chip>)}</div>
        </Field>
        <Field label={t('workouts.performance')} htmlFor="w-perf" className="sm:col-span-2" hint={t('workouts.performanceHint')}><Textarea id="w-perf" value={v.performance} onChange={(e) => setV({ ...v, performance: e.target.value })} /></Field>
      </div>
    </Modal>
  )
}

export default function WorkoutsPage() {
  const { t, num, date: fmtDate } = useI18n()
  const profile = useProfile()
  const { data, update } = useStore()
  const { dark } = useTheme()
  const [form, setForm] = useState<{ initial?: WorkoutLog } | null>(null)
  const list = [...data.workouts].sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))
  const g = workoutGuidance(profile.weightKg, profile.workoutMinutes || 60, 'moderate')
  const trainT = computeTargets(profile, { trainingDay: true })
  const restT = computeTargets(profile, { trainingDay: false })

  const comparison = useMemo(() => {
    const days = Array.from({ length: 30 }, (_, i) => addDays(today(), -i)).filter((d) => data.foodLog.some((e) => e.date === d))
    const tot = (d: string) => sumNutrients(data.foodLog.filter((e) => e.date === d).map(entryNutrients))
    const trainDays = days.filter((d) => data.workouts.some((w) => w.date === d))
    const restDays = days.filter((d) => !data.workouts.some((w) => w.date === d))
    const a = (ds: string[], k: 'kcal' | 'protein' | 'carbs' | 'fat') => Math.round(avg(ds.map((d) => tot(d)[k])))
    return { trainDays: trainDays.length, restDays: restDays.length, rows: (['kcal', 'protein', 'carbs', 'fat'] as const).map((k) => ({ k, train: a(trainDays, k), rest: a(restDays, k) })) }
  }, [data.foodLog, data.workouts])

  const chartData = [
    { name: t('macro.calories'), [t('workouts.trainTarget')]: trainT.calories, [t('workouts.restTarget')]: restT.calories, [t('workouts.trainActual')]: comparison.rows[0].train, [t('workouts.restActual')]: comparison.rows[0].rest },
  ]
  const macroData = (['protein', 'carbs', 'fat'] as const).map((k, i) => ({ name: t(`macro.${k}` as TKey), [t('workouts.trainActual')]: comparison.rows[i + 1].train, [t('workouts.restActual')]: comparison.rows[i + 1].rest }))
  const axis = dark ? '#94a3b8' : '#64748b'
  const weekCount = data.workouts.filter((w) => w.date > addDays(today(), -7)).length

  return (
    <div className="space-y-4">
      <PageHeader title={t('workouts.title')} subtitle={t('workouts.subtitle', { n: num(weekCount) })} actions={<Button onClick={() => setForm({})} data-testid="add-workout"><Plus className="h-4 w-4" />{t('workouts.log')}</Button>} />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader icon={<Timer className="h-5 w-5" />} title={t('workouts.pre')} />
          <CardBody className="space-y-1 text-sm">
            <p>{t('workouts.preText', { c1: num(g.preCarbs[0]), c2: num(g.preCarbs[1]), p1: num(g.preProtein[0]), p2: num(g.preProtein[1]) })}</p>
            <p className="text-xs text-slate-500">{t('workouts.preExamples')}</p>
          </CardBody>
        </Card>
        <Card>
          <CardHeader icon={<Utensils className="h-5 w-5" />} title={t('workouts.post')} />
          <CardBody className="space-y-1 text-sm">
            <p>{t('workouts.postText', { p1: num(g.postProtein[0]), p2: num(g.postProtein[1]), c1: num(g.postCarbs[0]), c2: num(g.postCarbs[1]) })}</p>
            <p className="text-xs text-slate-500">{t('workouts.postExamples')}</p>
          </CardBody>
        </Card>
        <Card>
          <CardHeader icon={<Droplets className="h-5 w-5" />} title={t('workouts.hydration')} />
          <CardBody className="space-y-1 text-sm">
            <p>{t('workouts.hydrationText', { b1: num(g.fluidBeforeMl[0]), b2: num(g.fluidBeforeMl[1]), d1: num(g.fluidDuringMlPerH[0]), d2: num(g.fluidDuringMlPerH[1]) })}</p>
            <p className="text-xs text-slate-500">{t('workouts.electrolytes')}</p>
          </CardBody>
        </Card>
        <Card>
          <CardHeader icon={<Moon className="h-5 w-5" />} title={t('workouts.rest')} />
          <CardBody className="space-y-1 text-sm">
            <p>{t('workouts.restText', { k: num(restT.calories), p: num(restT.proteinG) })}</p>
            <p className="text-xs text-slate-500">{t('workouts.distribution', { n: num(Math.round(0.4 * profile.weightKg)) })}</p>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader icon={<Flame className="h-5 w-5" />} title={t('workouts.compare')} subtitle={t('workouts.compareSub', { t: num(comparison.trainDays), r: num(comparison.restDays) })} />
        <CardBody className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="h-64" dir="ltr">
            <ResponsiveContainer>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke={dark ? '#1e293b' : '#e2e8f0'} />
                <XAxis dataKey="name" stroke={axis} fontSize={12} />
                <YAxis stroke={axis} fontSize={12} />
                <Tooltip contentStyle={{ background: dark ? '#0f172a' : '#fff', border: '1px solid #e2e8f0', borderRadius: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey={t('workouts.trainTarget')} fill="#a5b4fc" radius={[6, 6, 0, 0]} />
                <Bar dataKey={t('workouts.trainActual')} fill={MACRO_COLORS.protein} radius={[6, 6, 0, 0]} />
                <Bar dataKey={t('workouts.restTarget')} fill="#cbd5e1" radius={[6, 6, 0, 0]} />
                <Bar dataKey={t('workouts.restActual')} fill="#64748b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="h-64" dir="ltr">
            <ResponsiveContainer>
              <BarChart data={macroData}>
                <CartesianGrid strokeDasharray="3 3" stroke={dark ? '#1e293b' : '#e2e8f0'} />
                <XAxis dataKey="name" stroke={axis} fontSize={12} />
                <YAxis stroke={axis} fontSize={12} unit="g" />
                <Tooltip contentStyle={{ background: dark ? '#0f172a' : '#fff', border: '1px solid #e2e8f0', borderRadius: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey={t('workouts.trainActual')} fill={MACRO_COLORS.protein} radius={[6, 6, 0, 0]} />
                <Bar dataKey={t('workouts.restActual')} fill="#64748b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-slate-500 lg:col-span-2">{t('workouts.compareNote', { tk: num(trainT.calories), rk: num(restT.calories) })}</p>
        </CardBody>
      </Card>

      <Card>
        <CardHeader icon={<Dumbbell className="h-5 w-5" />} title={t('workouts.history')} />
        <CardBody>
          {list.length ? (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {list.map((w) => (
                <li key={w.id} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-300"><Dumbbell className="h-5 w-5" /></div>
                  <div className="min-w-0 flex-1">
                    <div className="font-medium">{t(`workoutType.${w.type}` as TKey)} · {num(w.durationMin)} {t('unit.min')} <Badge tone={w.intensity === 'high' ? 'rose' : w.intensity === 'moderate' ? 'amber' : 'slate'}>{t(`intensity.${w.intensity}` as TKey)}</Badge></div>
                    <div className="text-xs text-slate-500">{fmtDate(w.date, { weekday: 'short', month: 'short', day: 'numeric' })} · <span className="ltr-nums">{w.time}</span> · ≈{num(workoutKcal(w.type, w.intensity, w.durationMin, profile.weightKg))} {t('unit.kcal')} {w.muscles.length > 0 && `· ${w.muscles.map((m) => t(`muscle.${m}` as TKey)).join('، ')}`}</div>
                    {w.performance && <div className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{w.performance}</div>}
                  </div>
                  {isGym(w.id) ? <Badge tone="slate">{t('nav.gym')}</Badge> : <>
                  <Button variant="ghost" size="icon" onClick={() => setForm({ initial: w })} aria-label={t('common.edit')}><Pencil className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" onClick={() => update(['workouts'], (d) => ({ ...d, workouts: d.workouts.filter((x) => x.id !== w.id) }))} aria-label={t('common.delete')}><Trash2 className="h-4 w-4 text-rose-500" /></Button>
                  </>}
                </li>
              ))}
            </ul>
          ) : <EmptyState icon={<Dumbbell className="h-6 w-6" />} title={t('workouts.none')} text={t('workouts.noneText')} />}
        </CardBody>
      </Card>
      {form && <WorkoutForm initial={form.initial} onClose={() => setForm(null)} />}
    </div>
  )
}
