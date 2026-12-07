import type { DateKey } from './date'

/**
 * 写真の解析回数（この端末で数えたもの）。
 * アプリからは無料枠か有料かを知る方法がないので、回数が多い日に確認を出して使いすぎに気づけるようにする。
 */

/** 1日にこの回数を解析したあと、次の解析の前に確認を出す */
export const PHOTO_DAILY_CONFIRM_COUNT = 20

export interface PhotoUsage {
  date: DateKey
  /** その日に解析を送った回数 */
  count: number
  /** その日に「続ける」を選んだか（選んだらその日はもう確認しない） */
  confirmed: boolean
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

/** 保存してある値（JSON 文字列）を読む。壊れていたら null */
export function parsePhotoUsage(value: unknown): PhotoUsage | null {
  if (typeof value !== 'string') return null
  let data: unknown
  try {
    data = JSON.parse(value)
  } catch {
    return null
  }
  if (typeof data !== 'object' || data === null) return null
  const { date, count, confirmed } = data as Record<string, unknown>
  if (typeof date !== 'string' || !DATE_PATTERN.test(date)) return null
  if (typeof count !== 'number' || !Number.isInteger(count) || count < 0) return null
  if (typeof confirmed !== 'boolean') return null
  return { date, count, confirmed }
}

export function serializePhotoUsage(usage: PhotoUsage): string {
  return JSON.stringify(usage)
}

/** 今日の分を返す（日付が変わっていたら 0 回から数え直す） */
export function usageForToday(saved: PhotoUsage | null, today: DateKey): PhotoUsage {
  if (saved === null || saved.date !== today) return { date: today, count: 0, confirmed: false }
  return saved
}

/** 次の解析の前に確認が要るか */
export function needsUsageConfirm(usage: PhotoUsage): boolean {
  return usage.count >= PHOTO_DAILY_CONFIRM_COUNT && !usage.confirmed
}

/** 解析を1回送ったあとの値 */
export function countAnalysis(saved: PhotoUsage | null, today: DateKey): PhotoUsage {
  const usage = usageForToday(saved, today)
  return { ...usage, count: usage.count + 1 }
}

/** 「続ける」を選んだあとの値 */
export function confirmUsage(saved: PhotoUsage | null, today: DateKey): PhotoUsage {
  return { ...usageForToday(saved, today), confirmed: true }
}
