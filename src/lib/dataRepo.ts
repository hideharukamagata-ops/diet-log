import type { BackupData } from './backup'
import { db } from './db'

/**
 * この端末に保存したデータをすべて削除する
 * （プロフィール・体重・食事・お気に入り・設定。設定には API キーも入っている）。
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

/** 書き出し用に、この端末のデータを読む（API キーは読まない）。プロフィールがなければ null */
export async function readBackupData(): Promise<BackupData | null> {
  return db.transaction('r', [db.profile, db.weights, db.meals, db.favorites, db.settings], async () => {
    const [profile, weights, meals, favorites, firstUsed] = await Promise.all([
      db.profile.get('me'),
      db.weights.orderBy('date').toArray(),
      db.meals.toArray(),
      db.favorites.toArray(),
      db.settings.get('firstUsedAt'),
    ])
    if (!profile) return null
    return {
      profile,
      weights,
      meals,
      favorites,
      firstUsedAt: typeof firstUsed?.value === 'number' ? firstUsed.value : null,
    }
  })
}

/** 書き出したことを記録する（ホームのお知らせ用） */
export async function markExported(now: Date = new Date()) {
  await db.settings.put({ key: 'lastExportAt', value: now.getTime() })
}

export interface ExportStatus {
  lastExportAt: number | null
  firstUsedAt: number | null
}

export async function getExportStatus(): Promise<ExportStatus> {
  const [last, first] = await Promise.all([
    db.settings.get('lastExportAt'),
    db.settings.get('firstUsedAt'),
  ])
  return {
    lastExportAt: typeof last?.value === 'number' ? last.value : null,
    firstUsedAt: typeof first?.value === 'number' ? first.value : null,
  }
}

/**
 * 読み込んだデータで、今のデータをすべて置き換える。
 * この端末の API キーはファイルに入っていないので、そのまま残す。
 * 読み込んだ内容はファイルとして手元にあるので、書き出した日時は今にする。
 */
export async function replaceAllData(data: BackupData, now: Date = new Date()) {
  await db.transaction('rw', [db.profile, db.weights, db.meals, db.favorites, db.settings], async () => {
    await Promise.all([
      db.profile.clear(),
      db.weights.clear(),
      db.meals.clear(),
      db.favorites.clear(),
      db.settings.bulkDelete(['firstUsedAt', 'lastExportAt']),
    ])
    await db.profile.put(data.profile)
    await db.weights.bulkPut(data.weights)
    await db.meals.bulkPut(data.meals)
    await db.favorites.bulkPut(data.favorites)
    if (data.firstUsedAt !== null) await db.settings.put({ key: 'firstUsedAt', value: data.firstUsedAt })
    await db.settings.put({ key: 'lastExportAt', value: now.getTime() })
  })
}
