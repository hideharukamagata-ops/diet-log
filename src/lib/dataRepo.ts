import { db } from './db'

/**
 * この端末に保存したデータをすべて削除する
 * （プロフィール・体重・食事・お気に入り・設定。設定には今後 API キーも入る）。
 * 削除すると App がプロフィールなしと判断し、初回設定の画面に戻る。
 */
export async function deleteAllData() {
  await db.transaction('rw', [db.profile, db.weights, db.meals, db.favorites, db.settings], async () => {
    await Promise.all([
      db.profile.clear(),
      db.weights.clear(),
      db.meals.clear(),
      db.favorites.clear(),
      db.settings.clear(),
    ])
  })
}

export interface DataCounts {
  weights: number
  meals: number
  favorites: number
}

/** 削除の前に見せる件数 */
export async function countAllData(): Promise<DataCounts> {
  const [weights, meals, favorites] = await Promise.all([
    db.weights.count(),
    db.meals.count(),
    db.favorites.count(),
  ])
  return { weights, meals, favorites }
}
