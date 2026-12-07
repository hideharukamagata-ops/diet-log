import type { DateKey } from './date'
import { db } from './db'
import type { MealEntry, MealSource, MealType } from './types'

/** その日の食事の記録 */
export async function listMealsByDate(date: DateKey): Promise<MealEntry[]> {
  return db.meals.where('date').equals(date).toArray()
}

export interface NewMeal {
  date: DateKey
  mealType: MealType
  name: string
  kcal: number
  source: MealSource
}

/** 食事を記録する */
export async function addMeal(meal: NewMeal, now: Date = new Date()): Promise<number> {
  return db.meals.add({ ...meal, createdAt: now.getTime() })
}

/** 食事の記録を直す（区分・品名・kcal） */
export async function updateMeal(
  id: number,
  changes: Pick<MealEntry, 'mealType' | 'name' | 'kcal'>,
) {
  await db.meals.update(id, changes)
}

/** 食事の記録を削除する */
export async function deleteMeal(id: number) {
  await db.meals.delete(id)
}
