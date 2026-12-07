import type { DateKey } from './date'
import { db } from './db'
import { findFavorite, sortFavorites } from './favorite'
import type { Favorite, MealType } from './types'

/** お気に入りをすべて読む（よく使う順） */
export async function listFavorites(): Promise<Favorite[]> {
  return sortFavorites(await db.favorites.toArray())
}

/** お気に入りに追加する。品名と kcal が同じものがすでにあれば追加しない */
export async function addFavorite(
  name: string,
  kcal: number,
  now: Date = new Date(),
): Promise<'added' | 'exists'> {
  const ts = now.getTime()
  return db.transaction('rw', db.favorites, async () => {
    if (findFavorite(await db.favorites.toArray(), name, kcal)) return 'exists'
    // まだ使っていないものは、最近登録したものほど前に並ぶよう lastUsedAt に登録日時を入れる
    await db.favorites.add({ name: name.trim(), kcal, useCount: 0, lastUsedAt: ts, createdAt: ts })
    return 'added'
  })
}

/** お気に入りの品名と kcal を直す */
export async function updateFavorite(id: number, changes: Pick<Favorite, 'name' | 'kcal'>) {
  await db.favorites.update(id, changes)
}

/** お気に入りから外す（これまでの食事の記録は残る） */
export async function deleteFavorite(id: number) {
  await db.favorites.delete(id)
}

/** お気に入りから記録したときの情報（取り消し用） */
export interface FavoriteUse {
  mealId: number
  favoriteId: number
  previous: Pick<Favorite, 'useCount' | 'lastUsedAt'>
}

/** お気に入りから食事を記録し、使った回数を増やす */
export async function recordFromFavorite(
  favorite: Favorite,
  date: DateKey,
  mealType: MealType,
  now: Date = new Date(),
): Promise<FavoriteUse> {
  const ts = now.getTime()
  return db.transaction('rw', db.meals, db.favorites, async () => {
    const current = (await db.favorites.get(favorite.id)) ?? favorite
    const mealId = await db.meals.add({
      date,
      mealType,
      name: current.name,
      kcal: current.kcal,
      source: 'favorite',
      createdAt: ts,
    })
    await db.favorites.update(favorite.id, { useCount: current.useCount + 1, lastUsedAt: ts })
    return {
      mealId,
      favoriteId: favorite.id,
      previous: { useCount: current.useCount, lastUsedAt: current.lastUsedAt },
    }
  })
}

/** お気に入りからの記録を取り消す（記録を消し、使った回数を元に戻す） */
export async function undoFavoriteUse(use: FavoriteUse) {
  await db.transaction('rw', db.meals, db.favorites, async () => {
    await db.meals.delete(use.mealId)
    if (await db.favorites.get(use.favoriteId)) {
      await db.favorites.update(use.favoriteId, use.previous)
    }
  })
}
