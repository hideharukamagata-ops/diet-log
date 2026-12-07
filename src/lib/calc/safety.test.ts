import { describe, expect, it } from 'vitest'
import { calcBmi, isGoalBmiSafe, isPaceAllowed, minGoalWeightKg } from './safety'

describe('calcBmi', () => {
  it('体重 ÷ 身長(m)の2乗', () => {
    expect(calcBmi(72.25, 170)).toBeCloseTo(25.0)
  })
})

describe('minGoalWeightKg', () => {
  it('BMI 18.5 の体重を 0.1kg 単位で切り上げる', () => {
    expect(minGoalWeightKg(170)).toBe(53.5) // 53.465
    expect(minGoalWeightKg(160)).toBe(47.4) // 47.36
  })

  it('ちょうど割り切れるときは切り上げない', () => {
    expect(minGoalWeightKg(200)).toBe(74.0)
  })
})

describe('isGoalBmiSafe', () => {
  it('下限ちょうどは設定できる', () => {
    expect(isGoalBmiSafe(53.5, 170)).toBe(true)
    expect(isGoalBmiSafe(74.0, 200)).toBe(true)
  })

  it('下限より 0.1kg 軽いと設定できない', () => {
    expect(isGoalBmiSafe(53.4, 170)).toBe(false)
    expect(isGoalBmiSafe(73.9, 200)).toBe(false)
  })
})

describe('isPaceAllowed', () => {
  it('選択肢のペース（1%まで）は許可', () => {
    expect(isPaceAllowed(0.25)).toBe(true)
    expect(isPaceAllowed(1)).toBe(true)
  })

  it('1%を超えるペースや選択肢にない値は許可しない', () => {
    expect(isPaceAllowed(1.25)).toBe(false)
    expect(isPaceAllowed(2)).toBe(false)
    expect(isPaceAllowed(0.3)).toBe(false)
  })
})
