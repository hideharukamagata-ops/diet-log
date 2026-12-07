import { describe, expect, it } from 'vitest'
import {
  addDays,
  daysBetween,
  formatDateLabel,
  formatDateTime,
  formatMonthDay,
  parseDateKey,
  toDateKey,
  todayKey,
} from './date'

describe('parseDateKey', () => {
  it('その日の午前0時（現地時間）になる', () => {
    const date = parseDateKey('2026-12-07')
    expect([date.getFullYear(), date.getMonth(), date.getDate(), date.getHours()]).toEqual([
      2026, 11, 7, 0,
    ])
  })
})

describe('formatMonthDay', () => {
  it('「12月5日（土）」の形', () => {
    expect(formatMonthDay('2026-12-05', '2026-12-07')).toBe('12月5日（土）')
  })

  it('今日と違う年なら年をつける', () => {
    expect(formatMonthDay('2025-12-31', '2026-01-02')).toBe('2025年12月31日（水）')
  })
})

describe('formatDateLabel', () => {
  it('今日・昨日はことばで表す', () => {
    expect(formatDateLabel('2026-12-07', '2026-12-07')).toBe('今日')
    expect(formatDateLabel('2026-12-06', '2026-12-07')).toBe('昨日')
  })

  it('それより前は日付で表す', () => {
    expect(formatDateLabel('2026-12-04', '2026-12-07')).toBe('12月4日（金）')
  })

  it('年をまたいだ昨日も「昨日」', () => {
    expect(formatDateLabel('2025-12-31', '2026-01-01')).toBe('昨日')
  })
})

describe('toDateKey', () => {
  it('月と日を2桁にそろえる', () => {
    expect(toDateKey(new Date(2026, 0, 5))).toBe('2026-01-05')
  })

  it('午前0時ちょうどはその日になる', () => {
    expect(toDateKey(new Date(2026, 0, 1, 0, 0, 0))).toBe('2026-01-01')
  })

  it('午後11時59分はまだ前の日', () => {
    expect(toDateKey(new Date(2025, 11, 31, 23, 59, 59))).toBe('2025-12-31')
  })
})

describe('todayKey', () => {
  it('渡した時刻の日付を返す', () => {
    expect(todayKey(new Date(2026, 11, 7, 8, 30))).toBe('2026-12-07')
  })
})

describe('addDays', () => {
  it('月をまたいで進む', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01')
  })

  it('年をまたいで戻る', () => {
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31')
  })

  it('うるう年の2月29日を扱える', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01')
  })

  it('7日前（移動平均の範囲）を求められる', () => {
    expect(addDays('2026-12-07', -6)).toBe('2026-12-01')
  })
})

describe('daysBetween', () => {
  it('日付の差を数える', () => {
    expect(daysBetween('2026-11-30', '2026-12-07')).toBe(7)
    expect(daysBetween('2026-12-07', '2026-12-07')).toBe(0)
    expect(daysBetween('2026-12-07', '2026-12-01')).toBe(-6)
  })

  it('年やうるう年をまたいでも数える', () => {
    expect(daysBetween('2027-12-31', '2028-03-01')).toBe(61)
  })
})

describe('formatDateTime', () => {
  it('日付と時刻（分は2桁）', () => {
    expect(formatDateTime(new Date(2026, 11, 7, 21, 5), '2026-12-08')).toBe('12月7日（月） 21:05')
  })

  it('年が違えば年も付ける', () => {
    expect(formatDateTime(new Date(2025, 0, 2, 8, 30), '2026-12-08')).toBe('2025年1月2日（木） 8:30')
  })
})
