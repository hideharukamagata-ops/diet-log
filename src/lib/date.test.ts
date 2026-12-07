import { describe, expect, it } from 'vitest'
import { addDays, toDateKey, todayKey } from './date'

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
