import type { Equipment, FoodLogEntry, MealSlot, ProgressEntry, SupplementLog, UserData, WorkoutLog } from '@/types'
import { defaultProfile, emptyData } from '@/backend/defaults'
import { addDays, today, uid } from '@/lib/utils'
import { generatePlan, mulberry32 } from '@/engine/planner'
import { getFood, getRecipe, recipeServingWeight } from '@/engine/foods'

export const DEMO_EMAIL = 'demo@smartfit.local'
export const DEMO_PASSWORD = 'demo1234'

/** Realistic sample data: 21 days of logs, weights, measurements, workouts and supplements. */
export function buildDemoData(lang: 'en' | 'fa' = 'en'): UserData {
  const d = emptyData()
  const profile = {
    ...defaultProfile(lang === 'fa' ? 'سارا' : 'Sara'),
    age: 32, sex: 'female' as const, heightCm: 165, weightKg: 72, targetWeightKg: 64,
    activity: 'moderate' as const, exerciseDaysPerWeek: 4, resistanceDaysPerWeek: 3,
    workoutType: 'mixed' as const, workoutMinutes: 60, workoutTime: '18:00',
    goal: 'fat_loss' as const, diet: ['halal' as const], allergies: [], intolerances: [],
    mealSlots: ['breakfast', 'morning_snack', 'lunch', 'afternoon_snack', 'dinner'] as MealSlot[],
    equipment: ['stove', 'oven', 'microwave', 'air_fryer', 'rice_cooker', 'blender'] as Equipment[],
  }
  d.profile = profile
  const rng = mulberry32(42)
  const start = addDays(today(), -20)
  const breakfasts = ['omelette_goje', 'am_overnight_oats', 'nan_panir_sabzi', 'sn_yogurt_parfait', 'am_egg_toast', 'br_date_oatmeal']
  const lunches = ['ghormeh_sabzi', 'joojeh_kabab', 'med_chicken_bowl', 'mx_burrito_bowl', 'adas_polo', 'as_chicken_stirfry', 'loobia_polo']
  const dinners = ['sabzi_polo_mahi', 'kookoo_sabzi', 'it_caprese_chicken', 'me_lentil_soup', 'am_chicken_salad', 'mirza_ghasemi', 'as_teriyaki_salmon']
  const snacks = ['sn_cottage_fruit', 'sn_apple_pb', 'mast_o_khiar', 'sn_protein_shake', 'sn_boiled_eggs']
  const log: FoodLogEntry[] = []
  const addR = (date: string, slot: MealSlot, id: string, servings: number) => {
    const r = getRecipe(id)!
    log.push({ id: uid(), date, slot, recipeId: id, quantity: servings, unit: 'serving', servings, grams: Math.round(recipeServingWeight(r) * servings), createdAt: date + 'T12:00:00Z' })
  }
  const addF = (date: string, slot: MealSlot, id: string, grams: number) => {
    if (!getFood(id)) return
    log.push({ id: uid(), date, slot, foodId: id, quantity: grams, unit: 'g', grams, createdAt: date + 'T12:00:00Z' })
  }
  const workouts: WorkoutLog[] = []
  const progress: ProgressEntry[] = []
  const suppLogs: SupplementLog[] = []
  const creatineId = uid()
  const vitDId = uid()
  const wheyId = uid()
  d.supplements = [
    { id: creatineId, supplementId: 'creatine', brand: 'Kirkland', dose: '5 g', times: ['19:30'], days: 'daily', reminders: true, active: true },
    { id: vitDId, supplementId: 'vitamin_d', brand: 'Jamieson', dose: '1000 IU', nutrient: { key: 'vitD', amount: 25 }, times: ['08:00'], days: 'daily', reminders: true, active: true },
    { id: wheyId, supplementId: 'whey_isolate', brand: 'Allmax Isoflex', dose: '1 scoop (30 g)', times: ['19:30'], days: 'training', reminders: false, active: true },
  ]
  for (let i = 0; i <= 20; i++) {
    const date = addDays(start, i)
    const dow = new Date(date + 'T12:00:00').getDay()
    const training = [1, 2, 4, 5].includes(dow)
    {
      addR(date, 'breakfast', breakfasts[Math.floor(rng() * breakfasts.length)], 1)
      addR(date, 'lunch', lunches[Math.floor(rng() * lunches.length)], 1)
      addR(date, 'afternoon_snack', snacks[Math.floor(rng() * snacks.length)], 1)
      if (i < 20) addR(date, 'dinner', dinners[Math.floor(rng() * dinners.length)], rng() > 0.5 ? 1 : 0.75)
      if (rng() > 0.5) addF(date, 'morning_snack', 'apple', 182)
      if (training) addF(date, 'post_workout', 'whey_isolate', 30)
    }
    d.water.push({ id: uid(), date, ml: 1500 + Math.round(rng() * 8) * 125 })
    if (training) {
      const types = ['strength', 'strength', 'cardio', 'hiit'] as const
      const type = types[Math.floor(rng() * types.length)]
      workouts.push({ id: uid(), date, time: '18:00', type, durationMin: 50 + Math.round(rng() * 3) * 10, intensity: rng() > 0.6 ? 'high' : 'moderate', muscles: type === 'strength' ? (dow % 2 ? ['legs', 'glutes', 'core'] : ['chest', 'back', 'shoulders', 'arms']) : ['full_body'], performance: type === 'strength' ? (lang === 'fa' ? 'اسکات ۳×۸ با ۴۵ کیلو' : 'Squat 3×8 @ 45 kg') : undefined })
    }
    if (i % 2 === 0) {
      progress.push({ id: uid(), date, weightKg: Math.round((72 + 0.8 - i * 0.07 + (rng() - 0.5) * 0.5) * 10) / 10, waistCm: i % 7 === 0 ? Math.round((84 - i * 0.12) * 10) / 10 : undefined, hipsCm: i % 7 === 0 ? 102 - Math.round(i * 0.05 * 10) / 10 : undefined, notes: i === 14 ? (lang === 'fa' ? 'انرژی بهتر در تمرین‌ها' : 'More energy in workouts') : undefined })
    }
    for (const s of d.supplements) {
      if (s.days === 'training' && !training) continue
      suppLogs.push({ id: uid(), scheduleId: s.id, date, time: s.times[0], taken: i < 20 ? rng() > 0.12 : false })
    }
  }
  d.foodLog = log
  d.workouts = workouts
  d.progress = progress
  d.supplementLogs = suppLogs
  d.favorites = ['ghormeh_sabzi', 'joojeh_kabab', 'med_chicken_bowl', 'sn_cottage_fruit']
  const plan = generatePlan({ profile, startDate: today(), length: 7, name: lang === 'fa' ? 'برنامه هفتگی نمونه' : 'Sample 7-day plan', seed: 7, workouts })
  d.plans = [plan]
  d.activePlanId = plan.id
  return d
}
