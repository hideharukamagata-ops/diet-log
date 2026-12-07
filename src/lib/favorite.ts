import type { Favorite } from './types'

/** 食事画面に最初から並べる数（残りは「すべて表示」で出す） */
export const FAVORITES_SHOWN = 8

/**
 * よく使う順に並べる。
 * 使った回数が多い順 → 同じなら最近使った（登録した）順 → 同じなら登録した順。
 */
export function sortFavorites(favorites: readonly Favorite[]): Favorite[] {
  return [...favorites].sort(
    (a, b) => b.useCount - a.useCount || b.lastUsedAt - a.lastUsedAt || a.createdAt - b.createdAt,
  )
}

/** 品名と kcal が同じお気に入りを探す（品名の前後の空白は無視） */
export function findFavorite(
  favorites: readonly Favorite[],
  name: string,
  kcal: number,
): Favorite | undefined {
  const trimmed = name.trim()
  return favorites.find((f) => f.name === trimmed && f.kcal === kcal)
}
