import { describe, expect, it } from 'vitest'
import { toDateKey } from '../date'
import { estimateGoalDate, formatYearMonth } from './goal'

describe('estimateGoalDate', () => {
  it('70kg → 63kg を週0.35kg（0.5%）で減らすと22週後', () => {
    const date = estimateGoalDate(new Date(2026, 11, 7), 70, 63, 0.35)
    // ln(0.9) / ln(0.995) ≒ 21.02 → 切り上げて22週 = 154日後
    expect(date && toDateKey(date)).toBe('2027-05-10')
  })

  it('目標が今の体重以上なら null', () => {
    expect(estimateGoalDate(new Date(2026, 11, 7), 60, 60, 0.3)).toBeNull()
    expect(estimateGoalDate(new Date(2026, 11, 7), 60, 65, 0.3)).toBeNull()
  })

  it('減量ペースが0なら null', () => {
    expect(estimateGoalDate(new Date(2026, 11, 7), 70, 63, 0)).toBeNull()
  })
})

describe('formatYearMonth', () => {
  it('「2027年5月」の形', () => {
    expect(formatYearMonth(new Date(2027, 4, 10))).toBe('2027年5月')
  })
})
