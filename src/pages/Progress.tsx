import { useMemo, useState } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { LineChart as LineIcon, Plus, Trash2, Ruler, Scale, NotebookText, Info } from 'lucide-react'
import type { ProgressEntry } from '@/types'
import { useI18n } from '@/i18n/I18nProvider'
import type { TKey } from '@/i18n/en'
import { useProfile, useStore, useTargets } from '@/store/AppStore'
import { Button, Card, CardBody, CardHeader, EmptyState, Field, Input, Modal, Notice, PageHeader, Stat, Tabs, Textarea } from '@/components/ui'
import { addDays, avg, today, uid } from '@/lib/utils'
import { entryNutrients } from '@/engine/micronutrients'
import { sumNutrients } from '@/engine/nutrition'
import { useToast } from '@/components/Toast'
import { useTheme } from '@/components/Theme'
import { ExportBar } from '@/components/Export'
import { ProgressReport } from '@/components/Reports'
import { useReportCtx } from '@/components/useReportCtx'

const FIELDS: [keyof ProgressEntry, TKey, string][] = [
  ['weightKg', 'progress.weight', 'kg'],
  ['waistCm', 'progress.waist', 'cm'],
  ['hipsCm', 'progress.hips', 'cm'],
  ['chestCm', 'progress.chest', 'cm'],
  ['armCm', 'progress.arm', 'cm'],
  ['thighCm', 'progress.thigh', 'cm'],
  ['bodyFatPct', 'progress.bodyFat', '%'],
]

function EntryForm({ onClose }: { onClose: () => void }) {
  const { t } = useI18n()
  const { update, data } = useStore()
  const toast = useToast()
  const [v, setV] = useState<ProgressEntry>({ id: uid(), date: today() })
  const save = () => {
    const nums = FIELDS.map(([k]) => v[k] as number | undefined).filter((x) => x !== undefined)
    if (!nums.length && !v.notes?.trim()) return toast(t('progress.errEmpty'), 'error')
    if ((v.weightKg !== undefined && (v.weightKg < 30 || v.weightKg > 300)) || (v.bodyFatPct !== undefined && (v.bodyFatPct < 2 || v.bodyFatPct > 70))) return toast(t('progress.errRange'), 'error')
    update(['progress', 'profile'], (d) => ({
      ...d,
      progress: [...d.progress.filter((p) => p.date !== v.date), { ...(d.progress.find((p) => p.date === v.date) ?? {}), ...v }],
      profile: v.weightKg && v.date >= (d.progress.filter((p) => p.weightKg).map((p) => p.date).sort().pop() ?? '') ? { ...d.profile!, weightKg: v.weightKg } : d.profile,
    }))
    toast(t('progress.saved'))
    onClose()
    void data
  }
  const numField = (k: keyof ProgressEntry) => (
    <Input id={`pe-${k}`} type="number" step="0.1" value={(v[k] as number | undefined) ?? ''} onChange={(e) => setV({ ...v, [k]: e.target.value === '' ? undefined : Number(e.target.value) })} />
  )
  return (
    <Modal open onClose={onClose} title={t('progress.add')} footer={<><Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button><Button onClick={save} data-testid="save-progress">{t('common.save')}</Button></>}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label={t('common.date')} htmlFor="pe-date" className="sm:col-span-2"><Input id="pe-date" type="date" value={v.date} onChange={(e) => setV({ ...v, date: e.target.value })} /></Field>
        {FIELDS.map(([k, label, u]) => <Field key={k} label={`${t(label)} (${u})`} htmlFor={`pe-${k}`}>{numField(k)}</Field>)}
        <Field label={t('progress.notes')} htmlFor="pe-notes" className="sm:col-span-2" hint={t('progress.notesHint')}><Textarea id="pe-notes" value={v.notes ?? ''} onChange={(e) => setV({ ...v, notes: e.target.value })} /></Field>
      </div>
    </Modal>
  )
}

export function useProgressSeries(days = 90) {
  const { data } = useStore()
  return useMemo(() => [...data.progress].filter((p) => p.date >= addDays(today(), -days)).sort((a, b) => a.date.localeCompare(b.date)), [data.progress, days])
}

export default function ProgressPage() {
  const { t, num, date: fmtDate } = useI18n()
  const profile = useProfile()
  const tg = useTargets()
  const { data, update } = useStore()
  const { dark } = useTheme()
  const rc = useReportCtx()
  const [form, setForm] = useState(false)
  const [period, setPeriod] = useState<'week' | 'month'>('week')
  const series = useProgressSeries(120)
  const len = period === 'week' ? 7 : 30
  const from = addDays(today(), -(len - 1))
  const inRange = series.filter((p) => p.date >= from)
  const prevRange = series.filter((p) => p.date >= addDays(from, -len) && p.date < from)

  const report = useMemo(() => {
    const dates = Array.from({ length: len }, (_, i) => addDays(today(), -i))
    const logged = dates.filter((d) => data.foodLog.some((e) => e.date === d))
    const totals = logged.map((d) => sumNutrients(data.foodLog.filter((e) => e.date === d).map(entryNutrients)))
    const w = inRange.filter((p) => p.weightKg).map((p) => p.weightKg!)
    const pw = prevRange.filter((p) => p.weightKg).map((p) => p.weightKg!)
    const waist = inRange.filter((p) => p.waistCm).map((p) => p.waistCm!)
    const allWaist = series.filter((p) => p.waistCm)
    return {
      logged: logged.length,
      avgKcal: avg(totals.map((x) => x.kcal)),
      avgProtein: avg(totals.map((x) => x.protein)),
      proteinDays: totals.filter((x) => x.protein >= tg.proteinG * 0.9).length,
      workouts: data.workouts.filter((x) => x.date >= from).length,
      avgWeight: avg(w),
      weightChange: w.length && pw.length ? avg(w) - avg(pw) : w.length > 1 ? w[w.length - 1] - w[0] : null,
      waistChange: allWaist.length > 1 ? allWaist[allWaist.length - 1].waistCm! - allWaist[0].waistCm! : null,
      lastWaist: waist[waist.length - 1],
    }
  }, [len, data.foodLog, data.workouts, inRange, prevRange, series, tg.proteinG, from])

  const chart = series.map((p) => ({ date: fmtDate(p.date, { month: 'short', day: 'numeric' }), weight: p.weightKg, waist: p.waistCm }))
  const axis = dark ? '#94a3b8' : '#64748b'
  const startW = series.find((p) => p.weightKg)?.weightKg ?? profile.weightKg
  const currentW = [...series].reverse().find((p) => p.weightKg)?.weightKg ?? profile.weightKg
  const goalPct = startW === profile.targetWeightKg ? 100 : Math.max(0, Math.min(100, ((startW - currentW) / (startW - profile.targetWeightKg)) * 100))
  const summary: [string, string][] = [
    [t('progress.avgWeight'), report.avgWeight ? `${num(report.avgWeight, 1)} ${t('unit.kg')}` : '—'],
    [t('progress.weightChange'), report.weightChange !== null ? `${report.weightChange > 0 ? '+' : ''}${num(report.weightChange, 1)} ${t('unit.kg')}` : '—'],
    [t('progress.waistChange'), report.waistChange !== null ? `${report.waistChange > 0 ? '+' : ''}${num(report.waistChange, 1)} ${t('unit.cm')}` : '—'],
    [t('progress.daysLogged'), `${num(report.logged)} / ${num(len)}`],
    [t('progress.avgKcal'), `${num(report.avgKcal)} / ${num(tg.calories)}`],
    [t('progress.proteinDays'), `${num(report.proteinDays)} / ${num(report.logged)}`],
    [t('progress.workouts'), num(report.workouts)],
  ]

  return (
    <div className="space-y-4">
      <PageHeader title={t('progress.title')} subtitle={t('progress.subtitle')} actions={<>
        <Button onClick={() => setForm(true)} data-testid="add-progress"><Plus className="h-4 w-4" />{t('progress.add')}</Button>
        <ExportBar compact filename={`smartfit-progress-${period}`} build={() => <ProgressReport c={rc} title={period === 'week' ? t('progress.weeklyReport') : t('progress.monthlyReport')} subtitle={`${fmtDate(from)} – ${fmtDate(today())}`} entries={inRange} workouts={data.workouts.filter((w) => w.date >= from)} summary={summary} />} />
      </>} />
      <Notice tone="blue" icon={<Info className="h-4 w-4" />}>{t('progress.notOnlyWeight')}</Notice>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader icon={<LineIcon className="h-5 w-5" />} title={t('progress.trend')} subtitle={t('progress.trendSub')} />
          <CardBody>
            {chart.length > 1 ? (
              <div className="h-72" dir="ltr">
                <ResponsiveContainer>
                  <LineChart data={chart} margin={{ left: -10, right: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={dark ? '#1e293b' : '#e2e8f0'} />
                    <XAxis dataKey="date" stroke={axis} fontSize={11} />
                    <YAxis yAxisId="w" stroke="#10b981" fontSize={11} domain={['dataMin - 1', 'dataMax + 1']} />
                    <YAxis yAxisId="c" orientation="right" stroke="#6366f1" fontSize={11} domain={['dataMin - 2', 'dataMax + 2']} />
                    <Tooltip contentStyle={{ background: dark ? '#0f172a' : '#fff', border: '1px solid #e2e8f0', borderRadius: 12 }} />
                    <Line yAxisId="w" type="monotone" dataKey="weight" name={`${t('progress.weight')} (kg)`} stroke="#10b981" strokeWidth={2.5} dot={{ r: 3 }} connectNulls />
                    <Line yAxisId="c" type="monotone" dataKey="waist" name={`${t('progress.waist')} (cm)`} stroke="#6366f1" strokeWidth={2} dot={{ r: 3 }} connectNulls />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : <EmptyState icon={<Scale className="h-6 w-6" />} title={t('progress.noData')} text={t('progress.noDataText')} />}
          </CardBody>
        </Card>
        <Card>
          <CardHeader icon={<Scale className="h-5 w-5" />} title={t('progress.goal')} subtitle={`${num(startW, 1)} → ${num(profile.targetWeightKg, 1)} ${t('unit.kg')}`} />
          <CardBody className="space-y-3">
            <div className="text-3xl font-bold tabular-nums">{num(currentW, 1)} <span className="text-base font-normal text-slate-500">{t('unit.kg')}</span></div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-teal-500" style={{ width: `${goalPct}%` }} /></div>
            <div className="text-sm text-slate-500">{t('progress.goalPct', { n: num(goalPct) })}</div>
            {report.lastWaist && <div className="flex items-center gap-2 text-sm"><Ruler className="h-4 w-4 text-indigo-500" />{t('progress.waist')}: <b>{num(report.lastWaist, 1)} {t('unit.cm')}</b></div>}
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader icon={<NotebookText className="h-5 w-5" />} title={t('progress.report')} action={<Tabs value={period} onChange={setPeriod} items={[{ value: 'week', label: t('progress.week') }, { value: 'month', label: t('progress.month') }]} />} />
        <CardBody className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {summary.map(([k, v]) => <Stat key={k} label={k} value={v} />)}
        </CardBody>
        <CardBody className="pt-0"><p className="text-sm text-slate-600 dark:text-slate-300">{t(report.weightChange !== null && report.weightChange > 0.3 && profile.goal !== 'muscle_gain' ? 'progress.insightUp' : report.waistChange !== null && report.waistChange < 0 ? 'progress.insightWaist' : 'progress.insightGeneric')}</p></CardBody>
      </Card>

      <Card>
        <CardHeader title={t('progress.entries')} />
        <CardBody className="overflow-x-auto">
          {series.length ? (
            <table className="w-full min-w-[640px] text-sm">
              <thead><tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-700"><th className="py-2 text-start">{t('common.date')}</th>{FIELDS.map(([k, l]) => <th key={k} className="text-start">{t(l)}</th>)}<th className="text-start">{t('progress.notes')}</th><th /></tr></thead>
              <tbody>
                {[...series].reverse().map((p) => (
                  <tr key={p.id} className="border-b border-slate-100 dark:border-slate-800">
                    <td className="py-2">{fmtDate(p.date)}</td>
                    {FIELDS.map(([k]) => <td key={k} className="tabular-nums">{p[k] !== undefined ? num(p[k] as number, 1) : '—'}</td>)}
                    <td className="max-w-48 truncate text-xs">{p.notes}</td>
                    <td><Button variant="ghost" size="icon" onClick={() => update(['progress'], (d) => ({ ...d, progress: d.progress.filter((x) => x.id !== p.id) }))} aria-label={t('common.delete')}><Trash2 className="h-4 w-4 text-rose-500" /></Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p className="text-sm text-slate-500">{t('progress.noData')}</p>}
        </CardBody>
      </Card>
      {form && <EntryForm onClose={() => setForm(false)} />}
    </div>
  )
}
