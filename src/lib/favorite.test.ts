import { describe, expect, it } from 'vitest'
import { findFavorite, sortFavorites } from './favorite'
import type { Favorite } from './types'

const fav = (id: number, useCount: number, lastUsedAt: number, createdAt = id): Favorite => ({
  id,
  name: `品${id}`,
  kcal: 100 * id,
  useCount,
  lastUsedAt,
  createdAt,
})

describe('sortFavorites（よく使う順）', () => {
  it('使った回数が多い順', () => {
    const sorted = sortFavorites([fav(1, 2, 10), fav(2, 5, 5), fav(3, 0, 20)])
    expect(sorted.map((f) => f.id)).toEqual([2, 1, 3])
  })

  it('回数が同じなら最近使った順', () => {
    const sorted = sortFavorites([fav(1, 3, 10), fav(2, 3, 30), fav(3, 3, 20)])
    expect(sorted.map((f) => f.id)).toEqual([2, 3, 1])
  })

  it('まだ使っていないものは、最近登録した順', () => {
    // 登録したときは lastUsedAt に登録日時を入れる
    const sorted = sortFavorites([fav(1, 0, 100, 100), fav(2, 0, 300, 300), fav(3, 0, 200, 200)])
    expect(sorted.map((f) => f.id)).toEqual([2, 3, 1])
  })

  it('元の配列は変えない', () => {
    const list = [fav(1, 0, 1), fav(2, 9, 1)]
    sortFavorites(list)
    expect(list.map((f) => f.id)).toEqual([1, 2])
  })
})

describe('findFavorite', () => {
  const list = [
    { ...fav(1, 0, 0), name: 'ご飯（小盛り）', kcal: 160 },
    { ...fav(2, 0, 0), name: 'ご飯（大盛り）', kcal: 400 },
  ]

  it('品名と kcal が同じものを見つける（前後の空白は無視）', () => {
    expect(findFavorite(list, ' ご飯（小盛り） ', 160)?.id).toBe(1)
  })

  it('kcal が違えば別のもの', () => {
    expect(findFavorite(list, 'ご飯（小盛り）', 170)).toBeUndefined()
  })
})
