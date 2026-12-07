import { describe, expect, it } from 'vitest'
import {
  formatDiff,
  initialWeightFor,
  parseWeightInput,
  stepWeight,
  withDiffs,
  type WeightPoint,
} from './weight'

const ENTRIES: WeightPoint[] = [
  { date: '2026-12-01', weightKg: 73.0 },
  { date: '2026-12-03', weightKg: 72.6 },
  { date: '2026-12-06', weightKg: 72.4 },
]

describe('initialWeightFor（入力欄に最初から入れる値）', () => {
  it('その日の記録があればその値', () => {
    expect(initialWeightFor('2026-12-03', ENTRIES)).toBe(72.6)
  })

  it('その日の記録がなければ、その日より前で一番新しい記録（前回の値）', () => {
    expect(initialWeightFor('2026-12-07', ENTRIES)).toBe(72.4)
    expect(initialWeightFor('2026-12-05', ENTRIES)).toBe(72.6)
  })

  it('並び順に関係なく前回の値を選ぶ', () => {
    expect(initialWeightFor('2026-12-07', [...ENTRIES].reverse())).toBe(72.4)
  })

  it('それより前の記録がなければ、一番新しい記録', () => {
    expect(initialWeightFor('2026-11-20', ENTRIES)).toBe(72.4)
  })

  it('記録がひとつもなければ null', () => {
    expect(initialWeightFor('2026-12-07', [])).toBeNull()
  })
})

describe('stepWeight（±ボタン）', () => {
  it('0.1kg ずつ増減し、小数の誤差を出さない', () => {
    expect(stepWeight(72.3, 0.1)).toBe(72.4)
    expect(stepWeight(72.3, -0.1)).toBe(72.2)
    expect(stepWeight(65.0, -0.1)).toBe(64.9)
  })

  it('入力できる範囲（20〜300kg）を超えない', () => {
    expect(stepWeight(20.0, -0.1)).toBe(20)
    expect(stepWeight(300.0, 0.1)).toBe(300)
  })
})

describe('parseWeightInput', () => {
  it('0.1kg 単位の数値にする', () => {
    expect(parseWeightInput('72.34')).toEqual({ ok: true, value: 72.3 })
    expect(parseWeightInput('７２．５')).toEqual({ ok: true, value: 72.5 })
  })

  it('空や範囲外はメッセージを返す', () => {
    expect(parseWeightInput('').ok).toBe(false)
    expect(parseWeightInput('19.9').ok).toBe(false)
    expect(parseWeightInput('300.1').ok).toBe(false)
    expect(parseWeightInput('abc').ok).toBe(false)
  })

  it('範囲の端ちょうどは記録できる', () => {
    expect(parseWeightInput('20').ok).toBe(true)
    expect(parseWeightInput('300').ok).toBe(true)
  })
})

describe('withDiffs（履歴の差）', () => {
  it('新しい順に並べ、1つ前の記録との差をつける', () => {
    expect(withDiffs(ENTRIES)).toEqual([
      { date: '2026-12-06', weightKg: 72.4, diffKg: -0.2 },
      { date: '2026-12-03', weightKg: 72.6, diffKg: -0.4 },
      { date: '2026-12-01', weightKg: 73.0, diffKg: null },
    ])
  })
})

describe('formatDiff', () => {
  it('増えたときは +、減ったときは −、同じときは ±', () => {
    expect(formatDiff(0.3)).toBe('+0.3')
    expect(formatDiff(-0.4)).toBe('−0.4')
    expect(formatDiff(0)).toBe('±0.0')
    expect(formatDiff(-0.04)).toBe('±0.0')
  })
})
