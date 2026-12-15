import type { Profile, UserData } from '@/types'

export function emptyData(): UserData {
  return {
    profile: null,
    foodLog: [],
    water: [],
    favorites: [],
    plans: [],
    activePlanId: null,
    supplements: [],
    supplementLogs: [],
    workouts: [],
    progress: [],
    customFoods: [],
    settings: { allowShareLinks: false, notifications: false, uiMode: 'simple' },
  }
}

export function defaultProfile(name = ''): Profile {
  return {
    name,
    age: 30,
    sex: 'male',
    heightCm: 175,
    weightKg: 80,
    targetWeightKg: 75,
    activity: 'moderate',
    exerciseDaysPerWeek: 3,
    resistanceDaysPerWeek: 3,
    workoutType: 'strength',
    workoutMinutes: 60,
    workoutTime: '18:00',
    goal: 'fat_loss',
    diet: ['omnivore'],
    allergies: [],
    intolerances: [],
    conditions: [],
    mealSlots: ['breakfast', 'lunch', 'afternoon_snack', 'dinner'],
    mealTimes: {},
    equipment: ['stove', 'oven', 'microwave'],
    waterTargetMl: null,
    overrides: {},
  }
}

/** Fill in fields that older saved data may be missing. */
export function migrate(d: Partial<UserData>): UserData {
  const base = emptyData()
  const out = { ...base, ...d, settings: { ...base.settings, ...(d.settings ?? {}) } }
  if (out.profile) out.profile = { ...defaultProfile(), ...out.profile, overrides: { ...(out.profile.overrides ?? {}) } }
  return out
}
