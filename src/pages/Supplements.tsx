import { useMemo, useState } from 'react'
import { Pill, Plus, Bell, BellOff, Trash2, Pencil, CheckCircle2, Circle, ShieldAlert, ShoppingBag, BookOpen, History, Info } from 'lucide-react'
import type { NutrientKey, SupplementScheduleItem } from '@/types'
import { useI18n } from '@/i18n/I18nProvider'
import type { TKey } from '@/i18n/en'
import { useStore, useTargets } from '@/store/AppStore'
import { SUPPLEMENTS, SUPPLEMENT_MAP, type Supplement } from '@/data/supplements'
import { Badge, Button, Card, CardBody, CardHeader, EmptyState, Field, Input, Modal, Notice, PageHeader, Select, Switch, Tabs } from '@/components/ui'
import { useToast } from '@/components/Toast'
import { addDays, today, uid } from '@/lib/utils'
import { isTrainingDay } from '@/engine/planner'
import { entryNutrients } from '@/engine/micronutrients'
import { ExportBar } from '@/components/Export'
import { SupplementReport } from '@/components/Reports'
import { useReportCtx } from '@/components/useReportCtx'
import { MICRO_UNITS, type MicroKey } from '@/data/dri'

const EVIDENCE_TONE = { strong: 'green', moderate: 'amber', limited: 'slate' } as const

function SupplementCard({ s, onAdd }: { s: Supplement; onAdd: () => void }) {
  const { t, tr } = useI18n()
  const [open, setOpen] = useState(false)
  return (
    <Card>
      <CardHeader icon={<span className="text-lg">{s.emoji}</span>} title={tr(s.name)} subtitle={tr(s.purpose)} action={<Badge tone={EVIDENCE_TONE[s.evidence]}>{t(`evidence.${s.evidence}` as TKey)}</Badge>} />
      <CardBody className="space-y-2 text-sm">
        <p><b>{t('supp.usage')}:</b> {tr(s.usage)}</p>
        <p><b>{t('supp.timing')}:</b> {tr(s.timing)}</p>
        {open && (
          <>
            <p><b>{t('supp.benefits')}:</b> {tr(s.benefits)}</p>
            <p><b>{t('supp.serving')}:</b> {tr(s.serving)}</p>
            <Notice tone="rose" icon={<ShieldAlert className="h-4 w-4" />}><b>{t('supp.warnings')}:</b> {tr(s.warnings)}</Notice>
            <Notice tone="green" icon={<ShoppingBag className="h-4 w-4" />}><b>{t('supp.canada')}:</b> {tr(s.canada)}</Notice>
            <p className="text-xs text-slate-500">{tr(s.safety)}</p>
            <p className="text-xs text-slate-500"><BookOpen className="me-1 inline h-3 w-3" />{s.references.join(' · ')}</p>
          </>
        )}
        <div className="flex justify-between pt-1">
          <Button variant="ghost" size="sm" onClick={() => setOpen(!open)}>{open ? t('common.less') : t('common.more')}</Button>
          <Button size="sm" variant="subtle" onClick={onAdd}><Plus className="h-4 w-4" />{t('supp.addToSchedule')}</Button>
        </div>
      </CardBody>
    </Card>
  )
}

function ScheduleForm({ initial, onClose }: { initial: Partial<SupplementScheduleItem> & { supplementId: string }; onClose: () => void }) {
  const { t, tr } = useI18n()
  const { update } = useStore()
  const toast = useToast()
  const sup = SUPPLEMENT_MAP[initial.supplementId]
  const [v, setV] = useState<SupplementScheduleItem>({
    id: initial.id ?? uid(), supplementId: initial.supplementId, brand: initial.brand ?? '', dose: initial.dose ?? sup?.defaultDose ?? '', times: initial.times ?? ['08:00'], days: initial.days ?? 'daily', reminders: initial.reminders ?? true, active: initial.active ?? true, notes: initial.notes ?? '', nutrient: initial.nutrient ?? sup?.nutrient,
  })
  const save = () => {
    if (!v.dose.trim() || !v.times.length || v.times.some((x) => !/^\d{2}:\d{2}$/.test(x))) return toast(t('supp.errForm'), 'error')
    update(['supplements'], (d) => ({ ...d, supplements: d.supplements.some((s) => s.id === v.id) ? d.supplements.map((s) => (s.id === v.id ? v : s)) : [...d.supplements, v] }))
    toast(t('supp.savedItem'))
    onClose()
  }
  return (
    <Modal open onClose={onClose} title={`${sup?.emoji ?? ''} ${tr(sup?.name)}`} footer={<><Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button><Button onClick={save} data-testid="save-supp">{t('common.save')}</Button></>}>
      <div className="space-y-3">
        <Field label={t('supp.supplement')} htmlFor="sf-sup">
          <Select id="sf-sup" value={v.supplementId} onChange={(e) => { const s = SUPPLEMENT_MAP[e.target.value]; setV({ ...v, supplementId: e.target.value, dose: s.defaultDose, nutrient: s.nutrient }) }}>
            {SUPPLEMENTS.map((s) => <option key={s.id} value={s.id}>{tr(s.name)}</option>)}
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('supp.brand')} htmlFor="sf-brand"><Input id="sf-brand" value={v.brand} onChange={(e) => setV({ ...v, brand: e.target.value })} placeholder="Jamieson, Kirkland…" /></Field>
          <Field label={t('supp.dose')} htmlFor="sf-dose"><Input id="sf-dose" value={v.dose} onChange={(e) => setV({ ...v, dose: e.target.value })} /></Field>
        </div>
        {v.nutrient && (
          <Field label={`${t('supp.nutrientAmount')} – ${t(`micro.${v.nutrient.key}` as TKey)} (${MICRO_UNITS[v.nutrient.key as MicroKey]})`} htmlFor="sf-n" hint={t('supp.nutrientHint')}>
            <Input id="sf-n" type="number" step="any" value={v.nutrient.amount} onChange={(e) => setV({ ...v, nutrient: { key: v.nutrient!.key as NutrientKey, amount: Number(e.target.value) } })} />
          </Field>
        )}
        <Field label={t('supp.times')} htmlFor="sf-t0">
          <div className="space-y-2">
            {v.times.map((tm, i) => (
              <div key={i} className="flex gap-2">
                <Input id={`sf-t${i}`} type="time" value={tm} onChange={(e) => setV({ ...v, times: v.times.map((x, j) => (j === i ? e.target.value : x)) })} />
                {v.times.length > 1 && <Button variant="ghost" size="icon" onClick={() => setV({ ...v, times: v.times.filter((_, j) => j !== i) })} aria-label={t('common.remove')}><Trash2 className="h-4 w-4" /></Button>}
              </div>
            ))}
            {v.times.length < 4 && <Button size="sm" variant="outline" onClick={() => setV({ ...v, times: [...v.times, '20:00'] })}><Plus className="h-4 w-4" />{t('supp.addTime')}</Button>}
          </div>
        </Field>
        <Field label={t('supp.days')} htmlFor="sf-days">
          <Select id="sf-days" value={v.days} onChange={(e) => setV({ ...v, days: e.target.value as SupplementScheduleItem['days'] })}>
            {(['daily', 'training', 'rest'] as const).map((d) => <option key={d} value={d}>{t(`supp.days_${d}` as TKey)}</option>)}
          </Select>
        </Field>
        <Field label={t('progress.notes')} htmlFor="sf-notes"><Input id="sf-notes" value={v.notes} onChange={(e) => setV({ ...v, notes: e.target.value })} /></Field>
        <div className="flex flex-wrap gap-4">
          <Switch checked={v.reminders} onChange={(x) => setV({ ...v, reminders: x })} label={t('supp.reminders')} />
          <Switch checked={v.active} onChange={(x) => setV({ ...v, active: x })} label={t('supp.active')} />
        </div>
        <Notice tone="amber" icon={<Info className="h-4 w-4" />}>{t('supp.notPrescription')}</Notice>
      </div>
    </Modal>
  )
}

export default function SupplementsPage() {
  const { t, tr, num, date: fmtDate } = useI18n()
  const { data, update } = useStore()
  const tg = useTargets()
  const rc = useReportCtx()
  const [tab, setTab] = useState<'today' | 'schedule' | 'library' | 'history'>('today')
  const [form, setForm] = useState<(Partial<SupplementScheduleItem> & { supplementId: string }) | null>(null)
  const d = today()
  const training = data.profile ? isTrainingDay(d, data.profile, data.workouts).training : false
  const todays = data.supplements.filter((s) => s.active && (s.days === 'daily' || (s.days === 'training' ? training : !training)))
  const isTaken = (sid: string, time: string, date = d) => data.supplementLogs.some((l) => l.scheduleId === sid && l.date === date && l.time === time && l.taken)
  const toggleTaken = (sid: string, time: string) => {
    const taken = isTaken(sid, time)
    update(['supplementLogs'], (x) => ({
      ...x,
      supplementLogs: taken ? x.supplementLogs.filter((l) => !(l.scheduleId === sid && l.date === d && l.time === time)) : [...x.supplementLogs.filter((l) => !(l.scheduleId === sid && l.date === d && l.time === time)), { id: uid(), scheduleId: sid, date: d, time, taken: true }],
    }))
  }

  // Whey guidance: compare average protein from food (last 7 logged days) with the target.
  const avgProtein = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => addDays(d, -i - 1)).filter((x) => data.foodLog.some((e) => e.date === x))
    if (!days.length) return null
    const tot = days.map((x) => data.foodLog.filter((e) => e.date === x && !e.foodId?.startsWith('whey')).reduce((s, e) => s + entryNutrients(e).protein, 0))
    return tot.reduce((a, b) => a + b, 0) / tot.length
  }, [data.foodLog, d])
  const gap = avgProtein === null ? null : Math.max(0, tg.proteinG - avgProtein)
  const scoops = gap === null ? null : Math.min(2, Math.round(gap / 24))
  const loading = data.profile ? Math.round(0.3 * data.profile.weightKg) : 20

  const history = useMemo(() => Array.from({ length: 14 }, (_, i) => addDays(d, -i)), [d])

  return (
    <div className="space-y-4">
      <PageHeader title={t('supp.title')} subtitle={t('supp.subtitle')} actions={<>
        <Button onClick={() => setForm({ supplementId: 'creatine' })}><Plus className="h-4 w-4" />{t('supp.add')}</Button>
        <ExportBar compact filename="smartfit-supplements" build={() => <SupplementReport c={rc} items={data.supplements} logs={data.supplementLogs} />} />
      </>} />
      <Notice tone="amber" icon={<ShieldAlert className="h-4 w-4" />}>{t('supp.disclaimer')}</Notice>
      <Tabs value={tab} onChange={setTab} items={[{ value: 'today', label: t('supp.today') }, { value: 'schedule', label: t('supp.schedule') }, { value: 'library', label: t('supp.library') }, { value: 'history', label: t('supp.history') }]} />

      {tab === 'today' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader icon={<Pill className="h-5 w-5" />} title={t('supp.todayTitle')} subtitle={`${fmtDate(d, { weekday: 'long', month: 'long', day: 'numeric' })} · ${training ? t('plan.trainingDay') : t('plan.restDay')}`} />
            <CardBody>
              {todays.length ? (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {todays.flatMap((s) => s.times.map((time) => ({ s, time }))).sort((a, b) => a.time.localeCompare(b.time)).map(({ s, time }) => {
                    const done = isTaken(s.id, time)
                    return (
                      <li key={s.id + time}>
                        <button type="button" onClick={() => toggleTaken(s.id, time)} className="flex w-full items-center gap-3 py-3 text-start" data-testid="supp-toggle">
                          {done ? <CheckCircle2 className="h-6 w-6 shrink-0 text-brand-600" /> : <Circle className="h-6 w-6 shrink-0 text-slate-300" />}
                          <div className="min-w-0 flex-1">
                            <div className={`font-medium ${done ? 'text-slate-400 line-through' : ''}`}>{SUPPLEMENT_MAP[s.supplementId]?.emoji} {tr(SUPPLEMENT_MAP[s.supplementId]?.name)}</div>
                            <div className="text-xs text-slate-500">{s.dose}{s.brand ? ` · ${s.brand}` : ''}</div>
                          </div>
                          <span className="text-sm tabular-nums text-slate-500 ltr-nums">{time}</span>
                          {s.reminders ? <Bell className="h-4 w-4 text-slate-400" /> : <BellOff className="h-4 w-4 text-slate-300" />}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              ) : (
                <EmptyState icon={<Pill className="h-6 w-6" />} title={t('supp.noneToday')} text={t('supp.noneTodayText')} action={<Button size="sm" onClick={() => setTab('library')}>{t('supp.library')}</Button>} />
              )}
              {!data.settings.notifications && data.supplements.some((s) => s.reminders) && <p className="mt-3 text-xs text-slate-500">{t('supp.enableNotif')}</p>}
            </CardBody>
          </Card>
          <div className="space-y-4">
            <Card>
              <CardHeader icon={<span>🥛</span>} title={t('supp.wheyCalc')} />
              <CardBody className="space-y-2 text-sm">
                {gap === null ? <p className="text-slate-500">{t('supp.wheyNoData')}</p> : (
                  <>
                    <p>{t('supp.wheyAvg', { a: num(avgProtein!), t: num(tg.proteinG) })}</p>
                    <p className="font-medium">{scoops === 0 ? t('supp.wheyNone') : t('supp.wheyScoops', { n: num(scoops!), g: num(gap) })}</p>
                  </>
                )}
                <p className="text-xs text-slate-500">{t('supp.wheyFoodFirst')}</p>
              </CardBody>
            </Card>
            <Card>
              <CardHeader icon={<span>⚡</span>} title={t('supp.creatineCalc')} />
              <CardBody className="space-y-1 text-sm">
                <p>{t('supp.creatineMaint')}</p>
                <p>{t('supp.creatineLoad', { g: num(loading), d: num(Math.round(loading / 4)) })}</p>
                <p className="text-xs text-slate-500">{t('supp.creatineHydration')}</p>
              </CardBody>
            </Card>
          </div>
        </div>
      )}

      {tab === 'schedule' && (
        data.supplements.length ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {data.supplements.map((s) => (
              <Card key={s.id} className={s.active ? '' : 'opacity-60'}>
                <CardHeader icon={<span>{SUPPLEMENT_MAP[s.supplementId]?.emoji}</span>} title={tr(SUPPLEMENT_MAP[s.supplementId]?.name)} subtitle={`${s.dose}${s.brand ? ` · ${s.brand}` : ''}`} action={<div className="flex"><Button variant="ghost" size="icon" onClick={() => setForm(s)} aria-label={t('common.edit')}><Pencil className="h-4 w-4" /></Button><Button variant="ghost" size="icon" onClick={() => update(['supplements'], (x) => ({ ...x, supplements: x.supplements.filter((y) => y.id !== s.id) }))} aria-label={t('common.delete')}><Trash2 className="h-4 w-4 text-rose-500" /></Button></div>} />
                <CardBody className="flex flex-wrap gap-2 text-xs">
                  {s.times.map((tm) => <Badge key={tm} tone="blue"><span className="ltr-nums">{tm}</span></Badge>)}
                  <Badge>{t(`supp.days_${s.days}` as TKey)}</Badge>
                  {s.reminders && <Badge tone="green"><Bell className="h-3 w-3" />{t('supp.reminders')}</Badge>}
                  {!s.active && <Badge tone="amber">{t('supp.paused')}</Badge>}
                  {s.notes && <span className="w-full text-slate-500">{s.notes}</span>}
                </CardBody>
              </Card>
            ))}
          </div>
        ) : <EmptyState icon={<Pill className="h-6 w-6" />} title={t('supp.noSchedule')} action={<Button onClick={() => setForm({ supplementId: 'vitamin_d' })}><Plus className="h-4 w-4" />{t('supp.add')}</Button>} />
      )}

      {tab === 'library' && <div className="grid grid-cols-1 gap-3 md:grid-cols-2">{SUPPLEMENTS.map((s) => <SupplementCard key={s.id} s={s} onAdd={() => setForm({ supplementId: s.id })} />)}</div>}

      {tab === 'history' && (
        <Card>
          <CardHeader icon={<History className="h-5 w-5" />} title={t('supp.history')} subtitle={t('supp.historySub')} />
          <CardBody className="overflow-x-auto">
            {data.supplements.length ? (
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="text-xs text-slate-500"><th className="py-2 text-start">{t('supp.supplement')}</th>{history.slice(0, 14).reverse().map((h) => <th key={h} className="px-1 text-center font-normal">{fmtDate(h, { day: 'numeric' })}</th>)}<th className="text-end">%</th></tr>
                </thead>
                <tbody>
                  {data.supplements.map((s) => {
                    const days = history.filter((h) => data.profile && (s.days === 'daily' || (s.days === 'training') === isTrainingDay(h, data.profile, data.workouts).training))
                    const taken = days.filter((h) => s.times.every((tm) => isTaken(s.id, tm, h))).length
                    return (
                      <tr key={s.id} className="border-t border-slate-100 dark:border-slate-800">
                        <td className="py-2">{tr(SUPPLEMENT_MAP[s.supplementId]?.name)}</td>
                        {history.slice(0, 14).reverse().map((h) => {
                          const due = days.includes(h)
                          const ok = s.times.every((tm) => isTaken(s.id, tm, h))
                          return <td key={h} className="px-1 text-center">{!due ? <span className="text-slate-300">·</span> : ok ? <span className="text-brand-600">●</span> : <span className="text-slate-300">○</span>}</td>
                        })}
                        <td className="text-end tabular-nums">{days.length ? num((taken / days.length) * 100) : '—'}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            ) : <p className="text-sm text-slate-500">{t('supp.noSchedule')}</p>}
          </CardBody>
        </Card>
      )}
      {form && <ScheduleForm initial={form} onClose={() => setForm(null)} />}
    </div>
  )
}
