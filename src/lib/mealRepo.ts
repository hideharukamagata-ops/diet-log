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

/** 複数の食事をまとめて記録する（写真から推定した料理を1品ずつ。途中で失敗したら1品も残さない） */
export async function addMeals(meals: readonly NewMeal[], now: Date = new Date()) {
  const createdAt = now.getTime()
  await db.transaction('rw', db.meals, async () => {
    // 並び順が記録した順になるように、1ミリ秒ずつずらす
    await db.meals.bulkAdd(meals.map((meal, i) => ({ ...meal, createdAt: createdAt + i })) as MealEntry[])
  })
}
