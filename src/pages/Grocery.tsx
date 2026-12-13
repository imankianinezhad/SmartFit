import { useMemo, useState } from 'react'
import { CheckSquare, Square, RotateCcw } from 'lucide-react'
import type { MealPlan } from '@/types'
import { useI18n } from '@/i18n/I18nProvider'
import type { TKey } from '@/i18n/en'
import { useStore } from '@/store/AppStore'
import { groceryList, type GroceryLine } from '@/engine/planner'
import { getFood } from '@/engine/foods'
import { SUPPLEMENT_MAP } from '@/data/supplements'
import { Button, Card, CardBody, CardHeader, Chip, ProgressBar } from '@/components/ui'
import { ExportBar } from '@/components/Export'
import { GroceryReport } from '@/components/Reports'
import { useReportCtx } from '@/components/useReportCtx'

const ORDER = ['produce', 'meat', 'fish', 'dairy', 'grains', 'supplements', 'other']

export default function GroceryList({ plan, onChange }: { plan: MealPlan; onChange: (p: MealPlan) => void }) {
  const { t, tr, num } = useI18n()
  const { data } = useStore()
  const rc = useReportCtx()
  const [range, setRange] = useState<'all' | 'week1' | 'week2' | 'week3' | 'week4'>('all')
  const idx = range === 'all' ? undefined : Array.from({ length: 7 }, (_, i) => i + (Number(range.slice(-1)) - 1) * 7).filter((i) => i < plan.days.length)
  const lines = useMemo(() => groceryList(plan, idx), [plan, idx?.join(',')]) // eslint-disable-line
  const groups = ORDER.map((c) => [c, lines.filter((l) => l.category === c)] as [string, GroceryLine[]]).filter(([, l]) => l.length)
  const checked = plan.grocery ?? {}
  const days = idx?.length ?? plan.days.length
  const supps = data.supplements.filter((s) => s.active).map((s) => `${tr(SUPPLEMENT_MAP[s.supplementId]?.name)} – ${s.dose}${s.brand ? ` (${s.brand})` : ''} × ${num(days * s.times.length)}`)
  const done = lines.filter((l) => checked[l.key]).length
  const toggle = (k: string) => onChange({ ...plan, grocery: { ...checked, [k]: !checked[k] } })
  const approx = (l: GroceryLine) => {
    const f = getFood(l.foodId)
    const piece = f?.units.piece
    if (piece && piece >= 20) return `≈ ${num(Math.ceil(l.grams / piece))} ${t('unit.piece')}`
    return null
  }
  const weeks = Math.ceil(plan.days.length / 7)
  return (
    <div className="space-y-4">
      <Card>
        <CardBody className="flex flex-wrap items-center justify-between gap-3 pt-4">
          <div className="flex flex-wrap gap-2">
            <Chip active={range === 'all'} onClick={() => setRange('all')}>{t('grocery.allDays')}</Chip>
            {weeks > 1 && Array.from({ length: weeks }, (_, i) => <Chip key={i} active={range === `week${i + 1}`} onClick={() => setRange(`week${i + 1}` as typeof range)}>{t('grocery.week', { n: num(i + 1) })}</Chip>)}
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="ghost" onClick={() => onChange({ ...plan, grocery: {} })}><RotateCcw className="h-4 w-4" />{t('grocery.uncheck')}</Button>
            <ExportBar compact filename={`smartfit-grocery-${plan.startDate}`} build={() => <GroceryReport c={rc} title={`${t('grocery.title')} – ${plan.name}`} groups={groups} checked={checked} extra={supps} />} share={{ kind: 'grocery', title: `${t('grocery.title')} – ${plan.name}`, data: { groups: groups.map(([c, l]) => [c, l.map((x) => [x.foodId, x.grams])]) } }} />
          </div>
        </CardBody>
        <CardBody className="pt-0">
          <div className="mb-1 flex justify-between text-xs text-slate-500"><span>{t('grocery.progress')}</span><span>{num(done)} / {num(lines.length)}</span></div>
          <ProgressBar value={done} max={lines.length} />
          <p className="mt-2 text-xs text-slate-500">{t('grocery.note')}</p>
        </CardBody>
      </Card>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {groups.map(([cat, ls]) => (
          <Card key={cat}>
            <CardHeader title={t(`grocery.${cat}` as TKey)} subtitle={`${num(ls.length)} ${t('grocery.items')}`} />
            <CardBody>
              <ul className="space-y-1">
                {ls.map((l) => (
                  <li key={l.key}>
                    <button type="button" onClick={() => toggle(l.key)} className="flex w-full items-center gap-3 rounded-lg px-1 py-1.5 text-start hover:bg-slate-50 dark:hover:bg-slate-800/50" data-testid="grocery-item">
                      {checked[l.key] ? <CheckSquare className="h-5 w-5 shrink-0 text-brand-600" /> : <Square className="h-5 w-5 shrink-0 text-slate-400" />}
                      <span className={`flex-1 text-sm ${checked[l.key] ? 'text-slate-400 line-through' : ''}`}>{tr(getFood(l.foodId)?.name)}</span>
                      <span className="text-end text-xs tabular-nums text-slate-500">
                        {l.grams >= 1000 ? `${num(l.grams / 1000, 2)} ${t('unit.kg')}` : `${num(l.grams)} ${t('unit.g_short')}`}
                        {approx(l) && <span className="block">{approx(l)}</span>}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>
        ))}
        {supps.length > 0 && (
          <Card>
            <CardHeader title={t('grocery.supplements')} subtitle={t('grocery.suppNote')} />
            <CardBody>
              <ul className="space-y-1.5 text-sm">{supps.map((s) => <li key={s}>• {s}</li>)}</ul>
            </CardBody>
          </Card>
        )}
      </div>
    </div>
  )
}
