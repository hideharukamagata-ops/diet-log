import { Dexie, type EntityTable } from 'dexie'
import type { Favorite, MealEntry, Profile, Setting, WeightEntry } from './types'

/**
 * 端末内（IndexedDB）のデータベース。データはサーバーに送らない。
 * 項目を変えるときは version を上げて、移行処理を書くこと。
 */
export const db = new Dexie('taiju-memo') as Dexie & {
  profile: EntityTable<Profile, 'id'>
  weights: EntityTable<WeightEntry, 'date'>
  meals: EntityTable<MealEntry, 'id'>
  favorites: EntityTable<Favorite, 'id'>
  settings: EntityTable<Setting, 'key'>
}

db.version(1).stores({
  profile: 'id',
  weights: 'date',
  meals: '++id, date, [date+mealType]',
  favorites: '++id, name, lastUsedAt',
  settings: 'key',
})
