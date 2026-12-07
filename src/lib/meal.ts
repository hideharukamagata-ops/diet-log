import { parseDecimal } from './number'
import type { MealEntry, MealType } from './types'

/** 表示する順番 */
export const MEAL_TYPES: readonly MealType[] = ['breakfast', 'lunch', 'dinner', 'snack']

export const MEAL_TYPE_LABELS: Record<MealType, string> = {
  breakfast: '朝',
  lunch: '昼',
  dinner: '夕',
  snack: '間食',
}

/**
 * 時刻から、最初に選んでおく区分を決める。
 * 4:00〜9:59 朝 / 10:00〜14:59 昼 / 15:00〜20:59 夕 / それ以外（21:00〜翌3:59）間食
 */
export function mealTypeForTime(now: Date): MealType {
  const hour = now.getHours()
  if (hour >= 4 && hour < 10) return 'breakfast'
  if (hour >= 10 && hour < 15) return 'lunch'
  if (hour >= 15 && hour < 21) return 'dinner'
  return 'snack'
}

export const MEAL_LIMITS = {
  nameMaxLength: 40,
  kcal: { min: 0, max: 5000 },
} as const

export interface MealFormValues {
  name: string
  kcal: string
}

export type MealFormErrors = Partial<Record<keyof MealFormValues, string>>

export type MealInputResult =
  | { ok: true; value: { name: string; kcal: number } }
  | { ok: false; errors: MealFormErrors }

/** 品名と kcal をチェックする。kcal は整数に丸める */
export function parseMealInput(values: MealFormValues): MealInputResult {
  const errors: MealFormErrors = {}
  const name = values.name.trim()
  if (name === '') errors.name = '品名を入力してください'
  else if (name.length > MEAL_LIMITS.nameMaxLength)
    errors.name = `${MEAL_LIMITS.nameMaxLength}文字以内で入力してください`

  const { min, max } = MEAL_LIMITS.kcal
  const raw = parseDecimal(values.kcal)
  let kcal: number | null = null
  if (values.kcal.trim() === '') errors.kcal = 'カロリーを入力してください'
  else if (raw === null || raw < min || raw > max)
    errors.kcal = `${min}〜${max.toLocaleString('ja-JP')}kcal の範囲で入力してください`
  else kcal = Math.round(raw)

  if (Object.keys(errors).length > 0 || kcal === null) return { ok: false, errors }
  return { ok: true, value: { name, kcal } }
}

/** kcal の合計 */
export function sumKcal(meals: readonly Pick<MealEntry, 'kcal'>[]): number {
  return meals.reduce((total, meal) => total + meal.kcal, 0)
}

export interface MealGroup {
  mealType: MealType
  meals: MealEntry[]
  totalKcal: number
}

/** 区分ごとにまとめる（朝・昼・夕・間食の順。記録のない区分は含めない。区分の中は記録した順） */
export function groupByMealType(meals: readonly MealEntry[]): MealGroup[] {
  return MEAL_TYPES.map((mealType) => {
    const items = meals
      .filter((m) => m.mealType === mealType)
      .sort((a, b) => a.createdAt - b.createdAt)
    return { mealType, meals: items, totalKcal: sumKcal(items) }
  }).filter((group) => group.meals.length > 0)
}

/** 「1,234」の形 */
export function formatKcal(kcal: number): string {
  return Math.round(kcal).toLocaleString('ja-JP')
}
