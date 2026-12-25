// Shared domain types for SmartFit Nutrition.

export type Lang = 'en' | 'fa'
export interface Bi {
  en: string
  fa: string
}

export type Sex = 'male' | 'female'
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'very' | 'extreme'
export type FitnessGoal = 'weight_loss' | 'fat_loss' | 'muscle_gain' | 'maintenance' | 'healthy'
export type WorkoutType = 'strength' | 'cardio' | 'hiit' | 'mixed' | 'sports' | 'yoga' | 'none'
export type DietPref =
  | 'omnivore'
  | 'vegetarian'
  | 'vegan'
  | 'pescatarian'
  | 'halal'
  | 'dairy_free'
  | 'gluten_free'
  | 'low_carb'
export type Allergen = 'dairy' | 'egg' | 'gluten' | 'nuts' | 'peanut' | 'soy' | 'fish' | 'shellfish' | 'sesame'
export type Intolerance = 'lactose' | 'gluten' | 'fructose' | 'histamine'
export type MedicalCondition =
  | 'diabetes'
  | 'hypertension'
  | 'kidney_disease'
  | 'heart_disease'
  | 'pregnancy'
  | 'breastfeeding'
  | 'thyroid'
  | 'anticoagulants'
  | 'eating_disorder_history'
export type Equipment = 'stove' | 'oven' | 'microwave' | 'air_fryer' | 'rice_cooker' | 'pressure_cooker' | 'blender' | 'grill'
export type MealSlot =
  | 'breakfast'
  | 'morning_snack'
  | 'lunch'
  | 'afternoon_snack'
  | 'pre_workout'
  | 'post_workout'
  | 'dinner'
  | 'evening_snack'

export interface Profile {
  name: string
  age: number
  sex: Sex
  heightCm: number
  weightKg: number
  targetWeightKg: number
  activity: ActivityLevel
  exerciseDaysPerWeek: number
  resistanceDaysPerWeek: number
  workoutType: WorkoutType
  workoutMinutes: number
  workoutTime: string // HH:MM, preferred training time
  goal: FitnessGoal
  diet: DietPref[]
  allergies: Allergen[]
  intolerances: Intolerance[]
  conditions: MedicalCondition[]
  mealSlots: MealSlot[] // preferred meal schedule (non-workout slots)
  mealTimes: Partial<Record<MealSlot, string>>
  equipment: Equipment[]
  waterTargetMl: number | null // null = use calculated
  /** Adapt recipe proportions to the fitness goal (default on). */
  adaptRecipes?: boolean
  overrides: {
    calories?: number | null
    proteinG?: number | null
    carbsG?: number | null
    fatG?: number | null
  }
}

/** Nutrient vector, always expressed per 100 g for foods, or absolute for totals. */
export interface Nutrients {
  kcal: number
  protein: number
  carbs: number
  fat: number
  fiber: number
  vitA: number // µg RAE
  vitC: number // mg
  vitD: number // µg
  vitE: number // mg
  vitK: number // µg
  b1: number // mg thiamin
  b2: number // mg riboflavin
  b3: number // mg niacin
  b6: number // mg
  folate: number // µg DFE
  b12: number // µg
  calcium: number // mg
  iron: number // mg
  magnesium: number // mg
  zinc: number // mg
  potassium: number // mg
  sodium: number // mg
}
export type NutrientKey = keyof Nutrients

export type GroceryCategory = 'produce' | 'meat' | 'fish' | 'dairy' | 'grains' | 'supplements' | 'other'

export type UnitId =
  | 'g'
  | 'kg'
  | 'tbsp'
  | 'tsp'
  | 'cup'
  | 'bowl'
  | 'piale'
  | 'kafgir'
  | 'ladle'
  | 'slice'
  | 'piece'
  | 'serving'
  | 'ml'
  | 'scoop'

export interface Food {
  id: string
  name: Bi
  category: GroceryCategory
  group: string // display group e.g. grains, protein, vegetable
  per100: Nutrients
  /** Household units → grams for this food (approximate). */
  units: Partial<Record<UnitId, number>>
  defaultUnit: UnitId
  servingG: number
  servingLabel?: Bi
  allergens?: Allergen[]
  tags?: ('animal' | 'meat' | 'poultry' | 'fish' | 'shellfish' | 'dairy' | 'egg' | 'plant' | 'pork' | 'gluten')[]
  canadian?: Bi // where/how it is sold in Canada
  ingredients?: Bi // ingredient information
  source: string
  custom?: boolean
}

export interface RecipeIngredient {
  foodId: string
  grams: number // for the whole recipe
  note?: Bi
  optional?: boolean
}

export type Cuisine = 'iranian' | 'mediterranean' | 'italian' | 'asian' | 'american' | 'mexican' | 'middle_eastern'
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack'

export interface Recipe {
  id: string
  name: Bi
  description: Bi
  cuisine: Cuisine
  mealTypes: MealType[]
  servings: number
  prepMin: number
  cookMin: number
  difficulty: 'easy' | 'medium' | 'hard'
  emoji: string
  ingredients: RecipeIngredient[]
  steps: Bi[]
  portion: Bi // suggested portion size
  equipment?: Equipment[]
  tags?: ('high_protein' | 'low_calorie' | 'vegetarian' | 'vegan' | 'quick' | 'meal_prep' | 'traditional')[]
}

export interface FoodLogEntry {
  id: string
  date: string // YYYY-MM-DD
  slot: MealSlot
  foodId?: string
  recipeId?: string
  quantity: number
  unit: UnitId
  grams: number // resolved grams (for recipes: grams of one serving × servings)
  servings?: number
  /** Goal adaptation of the recipe that was eaten. */
  adapt?: FitnessGoal | null
  createdAt: string
}

export interface WaterLog {
  id: string
  date: string
  ml: number
}

export interface PlanItem {
  kind: 'recipe' | 'food'
  refId: string
  /** servings for recipes, grams for foods */
  amount: number
  /** Ingredient substitutions applied to this recipe instance. */
  subs?: Record<string, string>
  /** Goal adaptation applied to this recipe instance (see engine/adapt.ts). */
  adapt?: FitnessGoal | null
}

export interface PlannedMeal {
  slot: MealSlot
  time?: string
  items: PlanItem[]
}

export interface DayPlan {
  date: string
  training: boolean
  workoutTime?: string
  targetKcal: number
  targetProtein: number
  meals: PlannedMeal[]
}

export interface MealPlan {
  id: string
  name: string
  createdAt: string
  startDate: string
  length: number
  days: DayPlan[]
  grocery?: Record<string, boolean> // checked items
  seed: number
}

export interface Favorite {
  id: string
  recipeId: string
}

export interface SupplementScheduleItem {
  id: string
  supplementId: string
  brand: string
  dose: string // free-text dose, e.g. "5 g", "1000 IU"
  /** Optional numeric nutrient contribution per dose for UL checks. */
  nutrient?: { key: NutrientKey; amount: number }
  times: string[] // HH:MM reminder times
  days: 'daily' | 'training' | 'rest'
  reminders: boolean
  active: boolean
  notes?: string
}

export interface SupplementLog {
  id: string
  scheduleId: string
  date: string
  time: string
  taken: boolean
}

export interface WorkoutLog {
  id: string
  date: string
  time: string
  type: WorkoutType
  durationMin: number
  intensity: 'low' | 'moderate' | 'high'
  muscles: string[]
  performance?: string
}

export interface ProgressEntry {
  id: string
  date: string
  weightKg?: number
  waistCm?: number
  hipsCm?: number
  chestCm?: number
  armCm?: number
  thighCm?: number
  bodyFatPct?: number
  notes?: string
}

export interface Settings {
  allowShareLinks: boolean
  notifications: boolean
  /** 'simple' shows only cooking & recipes; 'full' shows every tool. */
  uiMode?: UiMode
}

export type UiMode = 'simple' | 'full'

export interface UserData {
  profile: Profile | null
  foodLog: FoodLogEntry[]
  water: WaterLog[]
  favorites: string[]
  plans: MealPlan[]
  activePlanId: string | null
  supplements: SupplementScheduleItem[]
  supplementLogs: SupplementLog[]
  workouts: WorkoutLog[]
  progress: ProgressEntry[]
  customFoods: Food[]
  settings: Settings
}

/** Rows touched since the last save, per collection, so other devices' rows are never overwritten or removed. */
export type RowChanges = Partial<Record<keyof UserData, { upsert: Set<string>; remove: Set<string> }>>

export interface AuthUser {
  id: string
  email: string
  name: string
}
