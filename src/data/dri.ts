import type { NutrientKey, Sex } from '@/types'

/**
 * Dietary Reference Intakes (DRIs) as adopted by Health Canada (Institute of Medicine / National Academies),
 * including the 2011 vitamin D & calcium update and the 2019 sodium & potassium update.
 * `rda` = RDA or AI (marked ai:true); `ul` = Tolerable Upper Intake Level.
 * `ulSupplementOnly` marks ULs that apply only to synthetic/supplemental forms (magnesium, folic acid,
 * niacin, vitamin E) – food sources are not counted toward those ULs.
 */

export type MicroKey = Exclude<NutrientKey, 'kcal' | 'protein' | 'carbs' | 'fat' | 'fiber'>

export const MICRO_KEYS: MicroKey[] = [
  'vitA', 'vitC', 'vitD', 'vitE', 'vitK', 'b1', 'b2', 'b3', 'b6', 'folate', 'b12',
  'calcium', 'iron', 'magnesium', 'zinc', 'potassium', 'sodium',
]

export const MICRO_UNITS: Record<MicroKey, string> = {
  vitA: 'µg', vitC: 'mg', vitD: 'µg', vitE: 'mg', vitK: 'µg', b1: 'mg', b2: 'mg', b3: 'mg', b6: 'mg',
  folate: 'µg', b12: 'µg', calcium: 'mg', iron: 'mg', magnesium: 'mg', zinc: 'mg', potassium: 'mg', sodium: 'mg',
}

export const AI_KEYS: MicroKey[] = ['vitK', 'potassium', 'sodium']
export const UL_SUPPLEMENT_ONLY: MicroKey[] = ['magnesium', 'folate', 'b3', 'vitE']

type Row = Partial<Record<MicroKey, number>>
interface Band {
  min: number
  max: number
  male: Row
  female: Row
  ul: Row
}

const ADULT_UL: Row = { vitA: 3000, vitC: 2000, vitD: 100, vitE: 1000, b3: 35, b6: 100, folate: 1000, calcium: 2500, iron: 45, magnesium: 350, zinc: 40, sodium: 2300 }

const BANDS: Band[] = [
  {
    min: 14, max: 18,
    male: { vitA: 900, vitC: 75, vitD: 15, vitE: 15, vitK: 75, b1: 1.2, b2: 1.3, b3: 16, b6: 1.3, folate: 400, b12: 2.4, calcium: 1300, iron: 11, magnesium: 410, zinc: 11, potassium: 3000, sodium: 1500 },
    female: { vitA: 700, vitC: 65, vitD: 15, vitE: 15, vitK: 75, b1: 1.0, b2: 1.0, b3: 14, b6: 1.2, folate: 400, b12: 2.4, calcium: 1300, iron: 15, magnesium: 360, zinc: 9, potassium: 2300, sodium: 1500 },
    ul: { vitA: 2800, vitC: 1800, vitD: 100, vitE: 800, b3: 30, b6: 80, folate: 800, calcium: 3000, iron: 45, magnesium: 350, zinc: 34, sodium: 2300 },
  },
  {
    min: 19, max: 30,
    male: { vitA: 900, vitC: 90, vitD: 15, vitE: 15, vitK: 120, b1: 1.2, b2: 1.3, b3: 16, b6: 1.3, folate: 400, b12: 2.4, calcium: 1000, iron: 8, magnesium: 400, zinc: 11, potassium: 3400, sodium: 1500 },
    female: { vitA: 700, vitC: 75, vitD: 15, vitE: 15, vitK: 90, b1: 1.1, b2: 1.1, b3: 14, b6: 1.3, folate: 400, b12: 2.4, calcium: 1000, iron: 18, magnesium: 310, zinc: 8, potassium: 2600, sodium: 1500 },
    ul: ADULT_UL,
  },
  {
    min: 31, max: 50,
    male: { vitA: 900, vitC: 90, vitD: 15, vitE: 15, vitK: 120, b1: 1.2, b2: 1.3, b3: 16, b6: 1.3, folate: 400, b12: 2.4, calcium: 1000, iron: 8, magnesium: 420, zinc: 11, potassium: 3400, sodium: 1500 },
    female: { vitA: 700, vitC: 75, vitD: 15, vitE: 15, vitK: 90, b1: 1.1, b2: 1.1, b3: 14, b6: 1.3, folate: 400, b12: 2.4, calcium: 1000, iron: 18, magnesium: 320, zinc: 8, potassium: 2600, sodium: 1500 },
    ul: ADULT_UL,
  },
  {
    min: 51, max: 70,
    male: { vitA: 900, vitC: 90, vitD: 15, vitE: 15, vitK: 120, b1: 1.2, b2: 1.3, b3: 16, b6: 1.7, folate: 400, b12: 2.4, calcium: 1000, iron: 8, magnesium: 420, zinc: 11, potassium: 3400, sodium: 1500 },
    female: { vitA: 700, vitC: 75, vitD: 15, vitE: 15, vitK: 90, b1: 1.1, b2: 1.1, b3: 14, b6: 1.5, folate: 400, b12: 2.4, calcium: 1200, iron: 8, magnesium: 320, zinc: 8, potassium: 2600, sodium: 1500 },
    ul: { ...ADULT_UL, calcium: 2000 },
  },
  {
    min: 71, max: 130,
    male: { vitA: 900, vitC: 90, vitD: 20, vitE: 15, vitK: 120, b1: 1.2, b2: 1.3, b3: 16, b6: 1.7, folate: 400, b12: 2.4, calcium: 1200, iron: 8, magnesium: 420, zinc: 11, potassium: 3400, sodium: 1500 },
    female: { vitA: 700, vitC: 75, vitD: 20, vitE: 15, vitK: 90, b1: 1.1, b2: 1.1, b3: 14, b6: 1.5, folate: 400, b12: 2.4, calcium: 1200, iron: 8, magnesium: 320, zinc: 8, potassium: 2600, sodium: 1500 },
    ul: { ...ADULT_UL, calcium: 2000 },
  },
]

const PREGNANCY: Row = { vitA: 770, vitC: 85, vitD: 15, vitE: 15, vitK: 90, b1: 1.4, b2: 1.4, b3: 18, b6: 1.9, folate: 600, b12: 2.6, calcium: 1000, iron: 27, magnesium: 350, zinc: 11, potassium: 2900, sodium: 1500 }
const LACTATION: Row = { vitA: 1300, vitC: 120, vitD: 15, vitE: 19, vitK: 90, b1: 1.4, b2: 1.6, b3: 17, b6: 2.0, folate: 500, b12: 2.8, calcium: 1000, iron: 9, magnesium: 320, zinc: 12, potassium: 2800, sodium: 1500 }

export interface DriResult {
  rda: Row
  ul: Row
  label: string
}

export function getDri(age: number, sex: Sex, opts: { pregnant?: boolean; lactating?: boolean } = {}): DriResult {
  const a = Math.max(14, Math.min(120, Math.round(age)))
  const band = BANDS.find((b) => a >= b.min && a <= b.max) ?? BANDS[2]
  let rda = sex === 'male' ? band.male : band.female
  let label = `${band.min}–${band.max === 130 ? '+' : band.max} ${sex}`
  if (sex === 'female' && opts.pregnant) {
    rda = { ...PREGNANCY, ...(a <= 18 ? { calcium: 1300, magnesium: 400, zinc: 12, iron: 27 } : {}) }
    label += ' (pregnancy)'
  } else if (sex === 'female' && opts.lactating) {
    rda = { ...LACTATION, ...(a <= 18 ? { calcium: 1300, magnesium: 360, zinc: 13, iron: 10 } : {}) }
    label += ' (lactation)'
  }
  return { rda, ul: band.ul, label }
}
