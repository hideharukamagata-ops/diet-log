import { describe, expect, it } from 'vitest'
import {
  confirmUsage,
  countAnalysis,
  needsUsageConfirm,
  parsePhotoUsage,
  PHOTO_DAILY_CONFIRM_COUNT,
  serializePhotoUsage,
  usageForToday,
} from './photoUsage'

const TODAY = '2026-12-08'

describe('parsePhotoUsage', () => {
  it('保存した値を読み戻せる', () => {
    const usage = { date: TODAY, count: 3, confirmed: false }
    expect(parsePhotoUsage(serializePhotoUsage(usage))).toEqual(usage)
  })

  it('壊れた値・形の違う値は null', () => {
    expect(parsePhotoUsage(undefined)).toBeNull()
    expect(parsePhotoUsage(5)).toBeNull()
    expect(parsePhotoUsage('{')).toBeNull()
    expect(parsePhotoUsage('null')).toBeNull()
    expect(parsePhotoUsage(JSON.stringify({ date: '12/8', count: 1, confirmed: false }))).toBeNull()
    expect(parsePhotoUsage(JSON.stringify({ date: TODAY, count: -1, confirmed: false }))).toBeNull()
    expect(parsePhotoUsage(JSON.stringify({ date: TODAY, count: 1.5, confirmed: false }))).toBeNull()
    expect(parsePhotoUsage(JSON.stringify({ date: TODAY, count: 1 }))).toBeNull()
  })
})

describe('usageForToday', () => {
  it('保存がなければ 0 回', () => {
    expect(usageForToday(null, TODAY)).toEqual({ date: TODAY, count: 0, confirmed: false })
  })

  it('日付が変わったら数え直し、確認も出し直す', () => {
    expect(usageForToday({ date: '2026-12-07', count: 25, confirmed: true }, TODAY)).toEqual({
      date: TODAY,
      count: 0,
      confirmed: false,
    })
  })

  it('今日の分はそのまま', () => {
    const usage = { date: TODAY, count: 4, confirmed: false }
    expect(usageForToday(usage, TODAY)).toEqual(usage)
  })
})

describe('needsUsageConfirm', () => {
  it('20回までは確認しない', () => {
    expect(PHOTO_DAILY_CONFIRM_COUNT).toBe(20)
    expect(needsUsageConfirm({ date: TODAY, count: 19, confirmed: false })).toBe(false)
  })

  it('20回解析したあと（21回目の前）に確認する', () => {
    expect(needsUsageConfirm({ date: TODAY, count: 20, confirmed: false })).toBe(true)
    expect(needsUsageConfirm({ date: TODAY, count: 30, confirmed: false })).toBe(true)
  })

  it('「続ける」を選んだ日は確認しない', () => {
    expect(needsUsageConfirm({ date: TODAY, count: 20, confirmed: true })).toBe(false)
  })
})

describe('countAnalysis / confirmUsage', () => {
  it('1回ずつ数える', () => {
    const first = countAnalysis(null, TODAY)
    expect(first).toEqual({ date: TODAY, count: 1, confirmed: false })
    expect(countAnalysis(first, TODAY).count).toBe(2)
  })

  it('前の日の分は持ち越さない', () => {
    expect(countAnalysis({ date: '2026-12-07', count: 20, confirmed: true }, TODAY)).toEqual({
      date: TODAY,
      count: 1,
      confirmed: false,
    })
  })

  it('続けると、回数はそのままで確認済みになる', () => {
    expect(confirmUsage({ date: TODAY, count: 20, confirmed: false }, TODAY)).toEqual({
      date: TODAY,
      count: 20,
      confirmed: true,
    })
  })
})
