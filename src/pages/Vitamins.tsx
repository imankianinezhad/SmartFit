import { useMemo, useState } from 'react'
import { FlaskConical, AlertTriangle, Info, Leaf, Stethoscope } from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'
import type { TKey } from '@/i18n/en'
import { useProfile, useStore, useTargets } from '@/store/AppStore'
import { analyzeMicros, entryNutrients, type MicroRow } from '@/engine/micronutrients'
import { MICRO_UNITS, AI_KEYS } from '@/data/dri'
import { foodNutrients, getFood } from '@/engine/foods'
import { scaleNutrients, sumNutrients } from '@/engine/nutrition'
import { Badge, Card, CardBody, CardHeader, Chip, EmptyState, Notice, PageHeader } from '@/components/ui'
import { addDays, today } from '@/lib/utils'
import { ExportBar } from '@/components/Export'
import { NutritionReport } from '@/components/Reports'
import { useReportCtx } from '@/components/useReportCtx'
import { Link } from 'react-router-dom'

const TONE = { low: 'rose', borderline: 'amber', adequate: 'green', above_ul: 'rose' } as const
const BAR = { low: 'bg-rose-500', borderline: 'bg-amber-500', adequate: 'bg-brand-500', above_ul: 'bg-rose-600' }

function Row({ r, onOpen, open }: { r: MicroRow; onOpen: () => void; open: boolean }) {
  const { t, tr, num } = useI18n()
  const unit = MICRO_UNITS[r.key]
  return (
    <li className="py-3">
      <button type="button" onClick={onOpen} className="w-full text-start" aria-expanded={open}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-medium">{t(`micro.${r.key}` as TKey)}</span>
            {AI_KEYS.includes(r.key) && <span className="text-[10px] text-slate-400">{r.key === 'sodium' ? 'CDRR' : 'AI'}</span>}
            <Badge tone={TONE[r.status]}>{t(`vit.status_${r.status}` as TKey)}</Badge>
          </div>
          <div className="text-sm tabular-nums text-slate-600 dark:text-slate-300">
            {num(r.intake, r.intake < 10 ? 1 : 0)} / {num(r.key === 'sodium' ? 2300 : r.rda, 1)} {unit}
            {r.fromSupplements > 0 && <span className="ms-1 text-xs text-indigo-500">(+{num(r.fromSupplements, 1)} {t('vit.fromSupp')})</span>}
          </div>
        </div>
        <div className="relative mt-2 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div className={`h-full rounded-full ${BAR[r.status]}`} style={{ width: `${Math.min(100, r.key === 'sodium' ? (r.intake / 2300) * 100 : r.pct)}%` }} />
        </div>
      </button>
      {open && (
        <div className="mt-3 space-y-2 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/50">
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div><div className="text-slate-500">{t('vit.intake')}</div><b>{num(r.intake, 1)} {unit}</b></div>
            <div><div className="text-slate-500">{t('vit.reference')}</div><b>{num(r.rda, 1)} {unit}</b></div>
            <div><div className="text-slate-500">{t('vit.ul')}</div><b>{r.ul ? `${num(r.ul)} ${unit}` : t('vit.noUl')}</b>{r.ulSupplementOnly && <div className="text-[10px] text-slate-500">{t('vit.ulSuppOnly')}</div>}</div>
          </div>
          {r.sources.length > 0 && (
            <div>
              <div className="mb-1 flex items-center gap-1 font-medium"><Leaf className="h-4 w-4 text-brand-600" />{t('vit.foodFirst')}</div>
              <div className="flex flex-wrap gap-1.5">
                {r.sources.map((id) => {
                  const f = getFood(id)!
                  const v = foodNutrients(f, f.servingG)[r.key]
                  return <Badge key={id} tone="green">{tr(f.name)} · {num(v, v < 10 ? 1 : 0)} {unit}/{num(f.servingG)}{t('unit.g_short')}</Badge>
                })}
              </div>
            </div>
          )}
          <p className="flex gap-1.5"><Stethoscope className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />{t(`vitInfo.${r.key}` as TKey)}</p>
          {r.status === 'above_ul' && <Notice tone="rose" icon={<AlertTriangle className="h-4 w-4" />}>{t(r.key === 'sodium' ? 'vit.sodiumHigh' : 'vit.aboveUl')}</Notice>}
        </div>
      )}
    </li>
  )
}

export default function VitaminsPage() {
  const { t, num, date: fmtDate } = useI18n()
  const profile = useProfile()
  const tg = useTargets()
  const { data } = useStore()
  const rc = useReportCtx()
  const [period, setPeriod] = useState<1 | 7 | 30>(7)
  const [open, setOpen] = useState<string | null>(null)
  const dates = useMemo(() => Array.from({ length: period }, (_, i) => addDays(today(), -i)), [period])
  const res = useMemo(() => analyzeMicros(profile, data.foodLog, dates, data.supplements), [profile, data.foodLog, dates, data.supplements])
  const low = res.rows.filter((r) => r.status === 'low')
  const avgTotals = useMemo(() => {
    const ds = dates.filter((d) => data.foodLog.some((e) => e.date === d))
    return scaleNutrients(sumNutrients(data.foodLog.filter((e) => ds.includes(e.date)).map(entryNutrients)), 1 / Math.max(1, ds.length))
  }, [dates, data.foodLog])
  const pregnancy = profile.conditions.includes('pregnancy') || profile.conditions.includes('breastfeeding')
  return (
    <div className="space-y-4">
      <PageHeader title={t('vit.title')} subtitle={t('vit.subtitle', { g: res.driLabel })} actions={<ExportBar compact filename="smartfit-micronutrients" build={() => <NutritionReport c={rc} title={t('vit.reportTitle')} subtitle={`${fmtDate(dates[dates.length - 1])} – ${fmtDate(dates[0])}`} totals={avgTotals} target={{ kcal: tg.calories, protein: tg.proteinG }} rows={res.rows} days={res.daysWithData} />} />} />
      <div className="flex flex-wrap items-center gap-2">
        {([1, 7, 30] as const).map((p) => <Chip key={p} active={period === p} onClick={() => setPeriod(p)}>{p === 1 ? t('common.today') : t('vit.lastDays', { n: num(p) })}</Chip>)}
        <span className="text-sm text-slate-500">{t('vit.daysAnalysed', { n: num(res.daysWithData) })}</span>
      </div>
      <Notice tone="blue" icon={<Info className="h-4 w-4" />}>{t('vit.uncertainty')}</Notice>
      {pregnancy && <Notice tone="amber" icon={<AlertTriangle className="h-4 w-4" />}>{t('vit.pregnancy')}</Notice>}
      {(profile.conditions.includes('kidney_disease') || profile.conditions.includes('anticoagulants')) && <Notice tone="amber" icon={<AlertTriangle className="h-4 w-4" />}>{t('vit.medications')}</Notice>}
      {res.daysWithData === 0 ? (
        <EmptyState icon={<FlaskConical className="h-6 w-6" />} title={t('vit.noData')} text={t('vit.noDataText')} action={<Link to="/log" className="text-sm font-medium text-brand-600">{t('nav.log')} →</Link>} />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader icon={<FlaskConical className="h-5 w-5" />} title={t('vit.analysis')} subtitle={t('vit.tapRow')} />
            <CardBody>
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {res.rows.map((r) => <Row key={r.key} r={r} open={open === r.key} onOpen={() => setOpen(open === r.key ? null : r.key)} />)}
              </ul>
            </CardBody>
          </Card>
          <div className="space-y-4">
            <Card>
              <CardHeader title={t('vit.summary')} />
              <CardBody className="space-y-2 text-sm">
                {low.length ? (
                  <>
                    <p>{t('vit.lowList')}</p>
                    <div className="flex flex-wrap gap-1.5">{low.map((r) => <Badge key={r.key} tone="rose">{t(`micro.${r.key}` as TKey)}</Badge>)}</div>
                    <p className="text-xs text-slate-500">{t('vit.lowAdvice')}</p>
                  </>
                ) : <p>{t('vit.allGood')}</p>}
              </CardBody>
            </Card>
            <Card>
              <CardHeader title={t('vit.legend')} />
              <CardBody className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                <p><Badge tone="rose">{t('vit.status_low')}</Badge> {t('vit.legendLow')}</p>
                <p><Badge tone="amber">{t('vit.status_borderline')}</Badge> {t('vit.legendBorder')}</p>
                <p><Badge tone="green">{t('vit.status_adequate')}</Badge> {t('vit.legendOk')}</p>
                <p><Badge tone="rose">{t('vit.status_above_ul')}</Badge> {t('vit.legendUl')}</p>
                <p className="pt-1">{t('vit.refs')}</p>
              </CardBody>
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}
