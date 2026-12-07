/**
 * 日付キー: 端末の現地時間での "YYYY-MM-DD" 文字列。
 * 1日の区切りは午前0時。記録はすべてこの形式の日付で管理する。
 */
export type DateKey = string

/** Date を日付キーに変換する（現地時間） */
export function toDateKey(date: Date): DateKey {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** 今日の日付キー */
export function todayKey(now: Date = new Date()): DateKey {
  return toDateKey(now)
}

/** 日付キーに日数を足す（負の数で過去へ） */
export function addDays(key: DateKey, days: number): DateKey {
  const [y, m, d] = key.split('-').map(Number)
  return toDateKey(new Date(y, m - 1, d + days))
}
