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

/** 日付キーを、その日の午前0時（現地時間）の Date にする */
export function parseDateKey(key: DateKey): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** 日付キーに日数を足す（負の数で過去へ） */
export function addDays(key: DateKey, days: number): DateKey {
  const date = parseDateKey(key)
  date.setDate(date.getDate() + days)
  return toDateKey(date)
}

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土']

/** 「12月5日（金）」の形。今日と違う年なら年もつける */
export function formatMonthDay(key: DateKey, today: DateKey): string {
  const date = parseDateKey(key)
  const md = `${date.getMonth() + 1}月${date.getDate()}日（${WEEKDAYS[date.getDay()]}）`
  return key.slice(0, 4) === today.slice(0, 4) ? md : `${date.getFullYear()}年${md}`
}

/** 「今日」「昨日」、それより前は「12月5日（金）」の形 */
export function formatDateLabel(key: DateKey, today: DateKey): string {
  if (key === today) return '今日'
  if (key === addDays(today, -1)) return '昨日'
  return formatMonthDay(key, today)
}

/** 日付キー a から b までの日数（b が後なら正）。夏時間などの影響を受けないように日付だけで数える */
export function daysBetween(a: DateKey, b: DateKey): number {
  const utc = (key: DateKey) => {
    const [y, m, d] = key.split('-').map(Number)
    return Date.UTC(y, m - 1, d)
  }
  return Math.round((utc(b) - utc(a)) / 86_400_000)
}

/** 「12月7日（月） 21:30」の形（書き出した日時の表示用） */
export function formatDateTime(date: Date, today: DateKey = todayKey()): string {
  const time = `${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`
  return `${formatMonthDay(toDateKey(date), today)} ${time}`
}
