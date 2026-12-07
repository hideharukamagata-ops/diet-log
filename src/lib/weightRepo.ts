import type { DateKey } from './date'
import { db } from './db'
import type { WeightEntry } from './types'

/** 体重の記録をすべて読む（新しい順） */
export async function listWeights(): Promise<WeightEntry[]> {
  return db.weights.orderBy('date').reverse().toArray()
}

/**
 * その日の体重を保存する（1日1件。すでにあれば上書き）。
 * 上書きのときは、最初に記録した日時（createdAt）を残す。
 */
export async function saveWeight(date: DateKey, weightKg: number, now: Date = new Date()) {
  const ts = now.getTime()
  await db.transaction('rw', db.weights, async () => {
    const existing = await db.weights.get(date)
    await db.weights.put({
      date,
      weightKg,
      createdAt: existing?.createdAt ?? ts,
      updatedAt: ts,
    })
  })
}

/** その日の体重の記録を削除する */
export async function deleteWeight(date: DateKey) {
  await db.weights.delete(date)
}
