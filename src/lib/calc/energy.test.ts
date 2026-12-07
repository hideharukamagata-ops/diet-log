import { describe, expect, it } from 'vitest'
import type { ActivityLevel, Sex, WeeklyPacePercent } from '../types'
import { ageAt, calcBmr, calcEnergyPlan } from './energy'

describe('ageAt', () => {
  it('誕生月になったら1つ上がる', () => {
    expect(ageAt(1990, 5, new Date(2026, 4, 1))).toBe(36)
  })

  it('誕生月の前はまだ上がらない', () => {
    expect(ageAt(1990, 5, new Date(2026, 3, 30))).toBe(35)
  })
})

describe('calcBmr（Mifflin-St Jeor 式）', () => {
  it('男性: 10×体重 + 6.25×身長 − 5×年齢 + 5', () => {
    expect(calcBmr({ sex: 'male', weightKg: 70, heightCm: 175, age: 30 })).toBeCloseTo(1648.75)
  })

  it('女性: 10×体重 + 6.25×身長 − 5×年齢 − 161', () => {
    expect(calcBmr({ sex: 'female', weightKg: 70, heightCm: 175, age: 30 })).toBeCloseTo(
      1482.75,
    )
  })
})

describe('calcEnergyPlan', () => {
  it('ふつうの活動・週0.5%: 消費カロリーから1日360kcal減らす', () => {
    const plan = calcEnergyPlan({
      sex: 'male',
      weightKg: 70,
      heightCm: 175,
      age: 30,
      goalWeightKg: 63,
      activityLevel: 'normal',
      weeklyPacePercent: 0.5,
    })
    expect(plan.tdee).toBeCloseTo(2885.3125)
    expect(plan.plannedWeeklyLossKg).toBeCloseTo(0.35)
    expect(plan.targetKcal).toBe(2525)
    expect(plan.adjustedToBmr).toBe(false)
  })

  it('週1%ちょうど: 100kg なら1週間に1.0kg', () => {
    const plan = calcEnergyPlan({
      sex: 'male',
      weightKg: 100,
      heightCm: 175,
      age: 30,
      goalWeightKg: 80,
      activityLevel: 'high',
      weeklyPacePercent: 1,
    })
    expect(plan.plannedWeeklyLossKg).toBeCloseTo(1.0)
  })

  it('目安が基礎代謝を下回るときは、基礎代謝まで引き上げる', () => {
    const plan = calcEnergyPlan({
      sex: 'male',
      weightKg: 120,
      heightCm: 170,
      age: 50,
      goalWeightKg: 80,
      activityLevel: 'low',
      weeklyPacePercent: 1,
    })
    // 基礎代謝 2017.5、消費 3026.25、1日1234kcal減らすと 1792 で基礎代謝を下回る
    expect(plan.targetKcal).toBe(2018)
    expect(plan.adjustedToBmr).toBe(true)
    // 実際に減らせる量は消費 − 目安
    expect(plan.dailyDeficitKcal).toBeCloseTo(3026.25 - 2018)
    expect(plan.effectiveWeeklyLossKg).toBeLessThan(plan.plannedWeeklyLossKg)
  })

  it('目標に届いているときは減らさない', () => {
    const plan = calcEnergyPlan({
      sex: 'female',
      weightKg: 55,
      heightCm: 160,
      age: 40,
      goalWeightKg: 55,
      activityLevel: 'normal',
      weeklyPacePercent: 0.5,
    })
    expect(plan.plannedWeeklyLossKg).toBe(0)
    expect(plan.targetKcal).toBe(Math.round(plan.tdee))
  })

  it('どの組み合わせでも、目安は基礎代謝を下回らない', () => {
    const sexes: Sex[] = ['male', 'female']
    const levels: ActivityLevel[] = ['low', 'normal', 'high']
    const paces: WeeklyPacePercent[] = [0.25, 0.5, 0.75, 1]
    for (const sex of sexes)
      for (const activityLevel of levels)
        for (const weeklyPacePercent of paces)
          for (const weightKg of [40, 60, 90, 150, 250]) {
            const plan = calcEnergyPlan({
              sex,
              weightKg,
              heightCm: 165,
              age: 45,
              goalWeightKg: 35,
              activityLevel,
              weeklyPacePercent,
            })
            expect(plan.targetKcal).toBeGreaterThanOrEqual(plan.bmr)
            expect(plan.dailyDeficitKcal).toBeGreaterThanOrEqual(0)
          }
  })
})
