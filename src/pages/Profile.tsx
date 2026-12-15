import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { Save, UserRound, Activity, Target, Salad, HeartPulse, Clock, CookingPot, Droplets } from 'lucide-react'
import type { ActivityLevel, Allergen, DietPref, Equipment, FitnessGoal, Intolerance, MealSlot, MedicalCondition, Profile, WorkoutType } from '@/types'
import { useI18n } from '@/i18n/I18nProvider'
import type { TKey } from '@/i18n/en'
import { useStore } from '@/store/AppStore'
import { defaultProfile } from '@/backend/defaults'
import { Button, Card, CardBody, CardHeader, Chip, Field, Input, Notice, PageHeader, Select, Switch } from '@/components/ui'
import { useToast } from '@/components/Toast'
import { computeTargets } from '@/engine/nutrition'
import { DEFAULT_SLOT_TIMES, SLOT_ORDER } from '@/engine/planner'

export const ACTIVITIES: ActivityLevel[] = ['sedentary', 'light', 'moderate', 'very', 'extreme']
export const GOALS: FitnessGoal[] = ['weight_loss', 'fat_loss', 'muscle_gain', 'maintenance', 'healthy']
const WORKOUT_TYPES: WorkoutType[] = ['strength', 'cardio', 'hiit', 'mixed', 'sports', 'yoga', 'none']
export const DIETS: DietPref[] = ['omnivore', 'halal', 'vegetarian', 'vegan', 'pescatarian', 'dairy_free', 'gluten_free', 'low_carb']
export const ALLERGENS: Allergen[] = ['dairy', 'egg', 'gluten', 'nuts', 'peanut', 'soy', 'fish', 'shellfish', 'sesame']
const INTOLERANCES: Intolerance[] = ['lactose', 'gluten', 'fructose', 'histamine']
const CONDITIONS: MedicalCondition[] = ['diabetes', 'hypertension', 'kidney_disease', 'heart_disease', 'pregnancy', 'breastfeeding', 'thyroid', 'anticoagulants', 'eating_disorder_history']
const EQUIPMENT: Equipment[] = ['stove', 'oven', 'microwave', 'air_fryer', 'rice_cooker', 'pressure_cooker', 'blender', 'grill']
const MAIN_SLOTS = SLOT_ORDER.filter((s) => s !== 'pre_workout' && s !== 'post_workout')

export const profileSchema = z
  .object({
    name: z.string().trim().max(60),
    age: z.number().int().min(14).max(100),
    heightCm: z.number().min(120).max(230),
    weightKg: z.number().min(30).max(300),
    targetWeightKg: z.number().min(30).max(300),
    exerciseDaysPerWeek: z.number().int().min(0).max(7),
    resistanceDaysPerWeek: z.number().int().min(0).max(7),
    workoutMinutes: z.number().int().min(0).max(300),
    waterTargetMl: z.number().min(500).max(8000).nullable(),
    mealSlots: z.array(z.string()).min(2),
  })
  .refine((p) => p.resistanceDaysPerWeek <= p.exerciseDaysPerWeek, { path: ['resistanceDaysPerWeek'] })

function toggle<T>(list: T[], v: T): T[] {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v]
}

function Section({ icon, title, subtitle, children }: { icon: ReactNode; title: string; subtitle?: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader icon={icon} title={title} subtitle={subtitle} />
      <CardBody>{children}</CardBody>
    </Card>
  )
}

export default function ProfilePage({ onboarding }: { onboarding?: boolean }) {
  const { t, num } = useI18n()
  const { data, update, user } = useStore()
  const nav = useNavigate()
  const toast = useToast()
  const [p, setP] = useState<Profile>(() => data.profile ?? defaultProfile(user?.name ?? ''))
  const [errors, setErrors] = useState<Record<string, boolean>>({})
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setP((x) => ({ ...x, [k]: v }))
  const numIn = (k: keyof Profile, step = 1) => (
    <Input
      id={k}
      type="number"
      inputMode="decimal"
      step={step}
      value={(p[k] as number | null) ?? ''}
      aria-invalid={!!errors[k]}
      onChange={(e) => set(k, (e.target.value === '' ? (k === 'waterTargetMl' ? null : 0) : Number(e.target.value)) as never)}
    />
  )

  const save = () => {
    const r = profileSchema.safeParse(p)
    if (!r.success) {
      setErrors(Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), true])))
      toast(t('profile.fixErrors'), 'error')
      return
    }
    setErrors({})
    const diet = p.diet.length ? p.diet : (['omnivore'] as DietPref[])
    update(['profile'], (d) => ({ ...d, profile: { ...p, diet } }))
    toast(t('profile.saved'))
    if (onboarding) nav('/')
  }

  const preview = (() => { try { return computeTargets(p) } catch { return null } })()
  const err = (k: string, key: TKey) => (errors[k] ? t(key) : null)

  return (
    <div className="space-y-4">
      <PageHeader title={onboarding ? t('profile.welcome') : t('profile.title')} subtitle={onboarding ? t('profile.welcomeText') : t('profile.subtitle')} actions={<Button onClick={save} data-testid="save-profile"><Save className="h-4 w-4" />{t('common.save')}</Button>} />

      <Section icon={<UserRound className="h-5 w-5" />} title={t('profile.basics')}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label={t('profile.name')} htmlFor="name"><Input id="name" value={p.name} onChange={(e) => set('name', e.target.value)} /></Field>
          <Field label={t('profile.age')} htmlFor="age" error={err('age', 'profile.errAge')}>{numIn('age')}</Field>
          <Field label={t('profile.sex')} htmlFor="sex" hint={t('profile.sexHint')}>
            <Select id="sex" value={p.sex} onChange={(e) => set('sex', e.target.value as Profile['sex'])}>
              <option value="female">{t('sex.female')}</option>
              <option value="male">{t('sex.male')}</option>
            </Select>
          </Field>
          <Field label={`${t('profile.height')} (${t('unit.cm')})`} htmlFor="heightCm" error={err('heightCm', 'profile.errHeight')}>{numIn('heightCm')}</Field>
          <Field label={`${t('profile.weight')} (${t('unit.kg')})`} htmlFor="weightKg" error={err('weightKg', 'profile.errWeight')}>{numIn('weightKg', 0.1)}</Field>
          <Field label={`${t('profile.targetWeight')} (${t('unit.kg')})`} htmlFor="targetWeightKg" error={err('targetWeightKg', 'profile.errWeight')}>{numIn('targetWeightKg', 0.1)}</Field>
        </div>
      </Section>

      <Section icon={<Activity className="h-5 w-5" />} title={t('profile.activity')}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label={t('profile.activityLevel')} htmlFor="activity" hint={t(`activityHint.${p.activity}` as TKey)} className="sm:col-span-2 lg:col-span-3">
            <Select id="activity" value={p.activity} onChange={(e) => set('activity', e.target.value as ActivityLevel)}>
              {ACTIVITIES.map((a) => <option key={a} value={a}>{t(`activity.${a}` as TKey)}</option>)}
            </Select>
          </Field>
          <Field label={t('profile.exerciseDays')} htmlFor="exerciseDaysPerWeek" error={err('exerciseDaysPerWeek', 'profile.errDays')}>{numIn('exerciseDaysPerWeek')}</Field>
          <Field label={t('profile.resistanceDays')} htmlFor="resistanceDaysPerWeek" error={err('resistanceDaysPerWeek', 'profile.errResistance')}>{numIn('resistanceDaysPerWeek')}</Field>
          <Field label={t('profile.workoutType')} htmlFor="workoutType">
            <Select id="workoutType" value={p.workoutType} onChange={(e) => set('workoutType', e.target.value as WorkoutType)}>
              {WORKOUT_TYPES.map((w) => <option key={w} value={w}>{t(`workoutType.${w}` as TKey)}</option>)}
            </Select>
          </Field>
          <Field label={`${t('profile.workoutDuration')} (${t('unit.min')})`} htmlFor="workoutMinutes" error={err('workoutMinutes', 'profile.errDuration')}>{numIn('workoutMinutes', 5)}</Field>
          <Field label={t('profile.workoutTime')} htmlFor="workoutTime"><Input id="workoutTime" type="time" value={p.workoutTime} onChange={(e) => set('workoutTime', e.target.value)} /></Field>
        </div>
      </Section>

      <Section icon={<Target className="h-5 w-5" />} title={t('profile.goal')}>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {GOALS.map((g) => (
            <button key={g} type="button" onClick={() => set('goal', g)} aria-pressed={p.goal === g} className={`rounded-xl border p-3 text-start text-sm transition ${p.goal === g ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-500/30 dark:bg-brand-900/30' : 'border-slate-200 hover:border-brand-300 dark:border-slate-700'}`}>
              <div className="font-semibold">{t(`goal.${g}` as TKey)}</div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t(`goalHint.${g}` as TKey)}</div>
            </button>
          ))}
        </div>
        <div className="mt-4 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
          <Switch checked={p.adaptRecipes !== false} onChange={(v) => set('adaptRecipes', v)} label={t('adapt.profileToggle')} />
          <p className="mt-1 text-xs text-slate-500">{t('adapt.profileHint')}</p>
        </div>
      </Section>

      <Section icon={<Salad className="h-5 w-5" />} title={t('profile.diet')} subtitle={t('profile.dietHint')}>
        <div className="space-y-4">
          <div>
            <div className="mb-2 text-sm font-medium">{t('profile.dietPrefs')}</div>
            <div className="flex flex-wrap gap-2">{DIETS.map((d) => <Chip key={d} active={p.diet.includes(d)} onClick={() => set('diet', toggle(p.diet, d))}>{t(`diet.${d}` as TKey)}</Chip>)}</div>
          </div>
          <div>
            <div className="mb-2 text-sm font-medium">{t('profile.allergies')}</div>
            <div className="flex flex-wrap gap-2">{ALLERGENS.map((a) => <Chip key={a} active={p.allergies.includes(a)} onClick={() => set('allergies', toggle(p.allergies, a))}>{t(`allergen.${a}` as TKey)}</Chip>)}</div>
          </div>
          <div>
            <div className="mb-2 text-sm font-medium">{t('profile.intolerances')}</div>
            <div className="flex flex-wrap gap-2">{INTOLERANCES.map((a) => <Chip key={a} active={p.intolerances.includes(a)} onClick={() => set('intolerances', toggle(p.intolerances, a))}>{t(`intolerance.${a}` as TKey)}</Chip>)}</div>
          </div>
        </div>
      </Section>

      <Section icon={<HeartPulse className="h-5 w-5" />} title={t('profile.medical')} subtitle={t('profile.medicalHint')}>
        <div className="flex flex-wrap gap-2">
          {CONDITIONS.filter((c) => p.sex === 'female' || (c !== 'pregnancy' && c !== 'breastfeeding')).map((c) => <Chip key={c} active={p.conditions.includes(c)} onClick={() => set('conditions', toggle(p.conditions, c))}>{t(`condition.${c}` as TKey)}</Chip>)}
        </div>
        {p.conditions.length > 0 && <Notice tone="amber" className="mt-3">{t('profile.medicalNotice')}</Notice>}
      </Section>

      <Section icon={<Clock className="h-5 w-5" />} title={t('profile.schedule')} subtitle={t('profile.scheduleHint')}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MAIN_SLOTS.map((s: MealSlot) => (
            <div key={s} className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 ${p.mealSlots.includes(s) ? 'border-brand-300 bg-brand-50/50 dark:border-brand-800 dark:bg-brand-900/20' : 'border-slate-200 dark:border-slate-700'}`}>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="h-4 w-4 accent-brand-600" checked={p.mealSlots.includes(s)} onChange={() => set('mealSlots', toggle(p.mealSlots, s))} />
                {t(`slot.${s}` as TKey)}
              </label>
              <Input type="time" className="h-8 w-28" value={p.mealTimes[s] ?? DEFAULT_SLOT_TIMES[s]} onChange={(e) => set('mealTimes', { ...p.mealTimes, [s]: e.target.value })} aria-label={t(`slot.${s}` as TKey)} />
            </div>
          ))}
        </div>
        {errors.mealSlots && <p className="mt-2 text-xs text-rose-600">{t('profile.errSlots')}</p>}
        <p className="mt-2 text-xs text-slate-500">{t('profile.workoutSlotsNote')}</p>
      </Section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Section icon={<CookingPot className="h-5 w-5" />} title={t('profile.equipment')}>
          <div className="flex flex-wrap gap-2">{EQUIPMENT.map((e) => <Chip key={e} active={p.equipment.includes(e)} onClick={() => set('equipment', toggle(p.equipment, e))}>{t(`equipment.${e}` as TKey)}</Chip>)}</div>
        </Section>
        <Section icon={<Droplets className="h-5 w-5" />} title={t('profile.water')}>
          <Field label={`${t('profile.waterTarget')} (${t('unit.ml')})`} htmlFor="waterTargetMl" hint={preview ? t('profile.waterAuto', { n: num(computeTargets({ ...p, waterTargetMl: null }).waterMl) }) : undefined} error={err('waterTargetMl', 'profile.errWater')}>
            {numIn('waterTargetMl', 50)}
          </Field>
        </Section>
      </div>

      {preview && (
        <Card className="bg-gradient-to-br from-brand-600 to-teal-600 text-white dark:from-brand-700 dark:to-teal-800">
          <CardBody className="flex flex-wrap items-center justify-between gap-4 pt-5">
            <div>
              <div className="text-sm opacity-80">{t('profile.previewTitle')}</div>
              <div className="text-2xl font-bold">{num(preview.calories)} {t('unit.kcal')} · {t('macro.protein')} {num(preview.proteinG)} {t('unit.g_short')}</div>
            </div>
            <Button variant="secondary" onClick={save}><Save className="h-4 w-4" />{t('common.save')}</Button>
          </CardBody>
        </Card>
      )}
    </div>
  )
}
