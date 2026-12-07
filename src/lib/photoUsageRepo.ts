import { todayKey, type DateKey } from './date'
import { db } from './db'
import {
  confirmUsage,
  countAnalysis,
  parsePhotoUsage,
  serializePhotoUsage,
  usageForToday,
  type PhotoUsage,
} from './photoUsage'

/** 写真の解析回数は、この端末の設定（photoUsage）にだけ置く。書き出しファイルには入れない */
const KEY = 'photoUsage'

async function readSaved(): Promise<PhotoUsage | null> {
  return parsePhotoUsage((await db.settings.get(KEY))?.value)
}

/** 今日の解析回数 */
export async function getPhotoUsage(today: DateKey = todayKey()): Promise<PhotoUsage> {
  return usageForToday(await readSaved(), today)
}

/** 解析を1回送ったことを記録し、記録後の値を返す */
export async function recordPhotoAnalysis(today: DateKey = todayKey()): Promise<PhotoUsage> {
  return db.transaction('rw', db.settings, async () => {
    const next = countAnalysis(await readSaved(), today)
    await db.settings.put({ key: KEY, value: serializePhotoUsage(next) })
    return next
  })
}

/** 「続ける」を選んだことを記録する（その日はもう確認しない） */
export async function confirmPhotoUsage(today: DateKey = todayKey()): Promise<void> {
  await db.transaction('rw', db.settings, async () => {
    const next = confirmUsage(await readSaved(), today)
    await db.settings.put({ key: KEY, value: serializePhotoUsage(next) })
  })
}
