import type { FitnessGoal } from '@/types'
import { useEffect, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { Link2Off } from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'
import type { TKey } from '@/i18n/en'
import { useStore } from '@/store/AppStore'
import { unpackPayload } from '@/backend/crypto'
import type { SharePayload } from '@/backend/types'
import type { MealPlan } from '@/types'
import { Button, Card, CardBody, EmptyState } from '@/components/ui'
import { PlanReport, RecipeReport } from '@/components/Reports'
import { getFood, getRecipe, type Subs } from '@/engine/foods'
import { LangThemeToggles, Logo } from '@/components/Layout'

/** Read-only view of a shared plan/recipe/grocery list. Works without signing in. */
export default function SharedPage() {
  const { t, tr, num, date } = useI18n()
  const { backend } = useStore()
  const [params] = useSearchParams()
  const [payload, setPayload] = useState<SharePayload | null | 'loading'>('loading')
  useEffect(() => {
    const d = params.get('d')
    const tok = params.get('t')
    ;(async () => {
      try {
        if (d) setPayload(await unpackPayload<SharePayload>(d))
        else if (tok && backend) setPayload(await backend.readShare(tok))
        else setPayload(null)
      } catch {
        setPayload(null)
      }
    })()
  }, [params, backend])
  const c = { t, tr, num, date, userName: '' }
  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950">
      <div className="mx-auto flex max-w-4xl items-center justify-between p-4"><Logo /><LangThemeToggles /></div>
      <div className="mx-auto max-w-4xl px-4 pb-10">
        {payload === 'loading' ? <p className="text-center text-slate-500">{t('common.loading')}</p> : !payload ? (
          <EmptyState icon={<Link2Off className="h-6 w-6" />} title={t('share.invalid')} text={t('share.invalidText')} action={<Link to="/"><Button>{t('share.open')}</Button></Link>} />
        ) : (
          <Card className="overflow-x-auto">
            <CardBody className="pt-4">
              <p className="mb-3 text-xs text-slate-500">{t('share.readOnly')} · {t(`share.kind_${payload.kind}` as TKey)} · {date(payload.createdAt)}</p>
              <div className="mx-auto w-fit shadow">
                {payload.kind === 'plan' && <PlanReport c={c} plan={payload.data as MealPlan} />}
                {payload.kind === 'recipe' && (() => { const d = payload.data as { recipeId: string; servings: number; subs: Subs; adapt?: FitnessGoal | null }; const r = getRecipe(d.recipeId); return r ? <RecipeReport c={c} recipe={r} servings={d.servings} subs={d.subs ?? {}} adapt={d.adapt} /> : null })()}
                {payload.kind === 'grocery' && (
                  <div className="bg-white p-8 text-slate-900" style={{ width: 794 }}>
                    <h1 className="mb-4 text-2xl font-bold">{payload.title}</h1>
                    {(payload.data as { groups: [string, [string, number][]][] }).groups.map(([cat, lines]) => (
                      <div key={cat} className="mb-3">
                        <div className="font-semibold text-emerald-700">{t(`grocery.${cat}` as TKey)}</div>
                        {lines.map(([id, g]) => <div key={id} className="flex justify-between border-b border-slate-100 py-1 text-sm"><span>☐ {tr(getFood(id)?.name)}</span><span>{num(g)} {t('unit.g_short')}</span></div>)}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardBody>
          </Card>
        )}
      </div>
    </div>
  )
}
