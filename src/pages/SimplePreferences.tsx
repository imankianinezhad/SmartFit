import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChefHat, ChevronDown, Save } from 'lucide-react'
import type { Allergen, DietPref, FitnessGoal, Profile } from '@/types'
import { useI18n } from '@/i18n/I18nProvider'
import type { TKey } from '@/i18n/en'
import { useStore } from '@/store/AppStore'
import { defaultProfile } from '@/backend/defaults'
import { Button, Card, CardBody, Chip, Field, Input, Select } from '@/components/ui'
import { useToast } from '@/components/Toast'
import { cn } from '@/lib/utils'
import { ALLERGENS, DIETS, GOALS, profileSchema } from './Profile'

const GOAL_EMOJI: Record<FitnessGoal, string> = { weight_loss: '⚖️', fat_loss: '🔥', muscle_gain: '💪', maintenance: '🎯', healthy: '🥗' }
const SIMPLE_DIETS = DIETS.filter((d) => d !== 'low_carb')

/** Short sign-up / preferences form for the simple version: goal, diet and allergies. Body details are optional. */
export default function SimplePreferences({ onboarding }: { onboarding?: boolean }) {
  const { t } = useI18n()
  const { data, update, user } = useStore()
  const nav = useNavigate()
  const toast = useToast()
  const [p, setP] = useState<Profile>(() => data.profile ?? { ...defaultProfile(user?.name ?? ''), goal: 'weight_loss' })
  const [more, setMore] = useState(false)
  const [bad, setBad] = useState(false)
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setP((x) => ({ ...x, [k]: v }))
  const toggleDiet = (d: DietPref) => {
    if (d === 'omnivore') return set('diet', ['omnivore'])
    const rest = p.diet.filter((x) => x !== 'omnivore')
    const next = rest.includes(d) ? rest.filter((x) => x !== d) : [...rest, d]
    set('diet', next.length ? next : ['omnivore'])
  }
  const toggleAllergy = (a: Allergen) => set('allergies', p.allergies.includes(a) ? p.allergies.filter((x) => x !== a) : [...p.allergies, a])
  const numIn = (k: 'age' | 'heightCm' | 'weightKg' | 'targetWeightKg') => (
    <Input id={`sp-${k}`} type="number" inputMode="decimal" value={p[k] || ''} onChange={(e) => set(k, Number(e.target.value) || 0)} />
  )

  const save = () => {
    if (!profileSchema.safeParse(p).success) { setBad(true); setMore(true); toast(t('profile.fixErrors'), 'error'); return }
    update(['profile'], (d) => ({ ...d, profile: { ...p, name: p.name.trim() } }))
    toast(t('setup.saved'))
    nav('/')
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="text-center">
        <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-brand-100 text-brand-700 dark:bg-brand-900/50 dark:text-brand-200"><ChefHat className="h-7 w-7" /></div>
        <h1 className="text-2xl font-bold sm:text-3xl">{onboarding ? t('setup.title') : t('setup.editTitle')}</h1>
        <p className="mt-1 text-slate-500">{t('setup.subtitle')}</p>
      </div>
      <Card>
        <CardBody className="space-y-6">
          <Field label={t('setup.name')} htmlFor="sp-name"><Input id="sp-name" value={p.name} onChange={(e) => set('name', e.target.value)} maxLength={60} /></Field>

          <div>
            <div className="mb-2 font-medium">{t('setup.goal')}</div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {GOALS.map((g) => (
                <button key={g} type="button" aria-pressed={p.goal === g} data-testid={`goal-${g}`} onClick={() => set('goal', g)}
                  className={cn('flex items-center gap-3 rounded-2xl border p-3 text-start transition', p.goal === g ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-500/30 dark:bg-brand-900/30' : 'border-slate-200 hover:border-brand-300 dark:border-slate-700')}>
                  <span className="text-2xl" aria-hidden>{GOAL_EMOJI[g]}</span>
                  <span className="font-medium">{t(`goal.${g}` as TKey)}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-2 font-medium">{t('setup.diet')}</div>
            <div className="flex flex-wrap gap-2">{SIMPLE_DIETS.map((d) => <Chip key={d} active={p.diet.includes(d)} onClick={() => toggleDiet(d)}>{t(`diet.${d}` as TKey)}</Chip>)}</div>
          </div>

          <div>
            <div className="mb-2 font-medium">{t('setup.allergies')}</div>
            <div className="flex flex-wrap gap-2">
              <Chip active={!p.allergies.length} onClick={() => set('allergies', [])}>{t('setup.noAllergies')}</Chip>
              {ALLERGENS.map((a) => <Chip key={a} active={p.allergies.includes(a)} onClick={() => toggleAllergy(a)}>{t(`allergen.${a}` as TKey)}</Chip>)}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-700">
            <button type="button" className="flex w-full items-center justify-between gap-2 p-3 text-start text-sm font-medium" aria-expanded={more} onClick={() => setMore(!more)}>
              {t('setup.more')}
              <ChevronDown className={cn('h-4 w-4 shrink-0 transition', more && 'rotate-180')} />
            </button>
            {more && (
              <div className="grid grid-cols-2 gap-3 border-t border-slate-200 p-3 dark:border-slate-700">
                <Field label={t('profile.age')} htmlFor="sp-age" error={bad && !(p.age >= 14 && p.age <= 100) ? t('profile.errAge') : null}>{numIn('age')}</Field>
                <Field label={t('profile.sex')} htmlFor="sp-sex">
                  <Select id="sp-sex" value={p.sex} onChange={(e) => set('sex', e.target.value as Profile['sex'])}>
                    <option value="female">{t('sex.female')}</option>
                    <option value="male">{t('sex.male')}</option>
                  </Select>
                </Field>
                <Field label={`${t('profile.height')} (${t('unit.cm')})`} htmlFor="sp-heightCm" error={bad && !(p.heightCm >= 120 && p.heightCm <= 230) ? t('profile.errHeight') : null}>{numIn('heightCm')}</Field>
                <Field label={`${t('profile.weight')} (${t('unit.kg')})`} htmlFor="sp-weightKg" error={bad && !(p.weightKg >= 30 && p.weightKg <= 300) ? t('profile.errWeight') : null}>{numIn('weightKg')}</Field>
              </div>
            )}
          </div>

          <Button size="lg" className="w-full" onClick={save} data-testid="save-prefs">
            {onboarding ? <ChefHat className="h-5 w-5" /> : <Save className="h-5 w-5" />}
            {onboarding ? t('setup.start') : t('setup.save')}
          </Button>
        </CardBody>
      </Card>
    </div>
  )
}
