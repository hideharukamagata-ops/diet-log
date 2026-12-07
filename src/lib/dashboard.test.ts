import { describe, expect, it } from 'vitest'
import { calcEnergyPlan } from './calc/energy'
import { summarizeCalories, summarizeWeight, targetKcalFor } from './dashboard'
import type { Profile } from './types'

const w = (date: string, weightKg: number) => ({ date, weightKg })

describe('summarizeCalories', () => {
  it('目安より少ないときは「あと○kcal」', () => {
    expect(summarizeCalories(1380, 2000)).toEqual({
      intakeKcal: 1380,
      targetKcal: 2000,
      status: 'under',
      amountKcal: 620,
      ratio: 0.69,
    })
  })

  it('目安ちょうどは under で残り 0', () => {
    const s = summarizeCalories(2000, 2000)
    expect(s.status).toBe('under')
    expect(s.amountKcal).toBe(0)
    expect(s.ratio).toBe(1)
  })

  it('目安を超えたら over と超えた分。棒は 1 で止める', () => {
    const s = summarizeCalories(2120, 2000)
    expect(s.status).toBe('over')
    expect(s.amountKcal).toBe(120)
    expect(s.ratio).toBe(1)
  })

  it('まだ何も食べていないとき', () => {
    const s = summarizeCalories(0, 1800)
    expect(s).toMatchObject({ status: 'under', amountKcal: 1800, ratio: 0 })
  })
})

describe('summarizeWeight', () => {
  it('直近7日間に記録があれば7日平均を使う', () => {
    const s = summarizeWeight([w('2026-12-01', 72), w('2026-12-07', 71.5)], 65, '2026-12-07')
    expect(s.basis).toEqual({ kind: 'trend', kg: 71.8 })
    expect(s.todayKg).toBe(71.5)
    expect(s.remainingKg).toBe(6.8)
  })

  it('今日の記録がなければ todayKg は null', () => {
    const s = summarizeWeight([w('2026-12-05', 70)], 65, '2026-12-07')
    expect(s.todayKg).toBeNull()
    expect(s.basis).toEqual({ kind: 'trend', kg: 70 })
  })

  it('直近7日間に記録がなければ、一番新しい記録を使う', () => {
    const s = summarizeWeight([w('2026-11-01', 73), w('2026-11-20', 72)], 65, '2026-12-07')
    expect(s.basis).toEqual({ kind: 'latest', kg: 72, date: '2026-11-20' })
    expect(s.remainingKg).toBe(7)
  })

  it('目標に届いていれば残りは 0', () => {
    const s = summarizeWeight([w('2026-12-07', 64.8)], 65, '2026-12-07')
    expect(s.remainingKg).toBe(0)
  })

  it('記録がひとつもなければ basis と残りは null', () => {
    const s = summarizeWeight([], 65, '2026-12-07')
    expect(s.basis).toBeNull()
    expect(s.remainingKg).toBeNull()
  })
})

describe('targetKcalFor', () => {
  const profile: Profile = {
    id: 'me',
    heightCm: 170,
    sex: 'male',
    birthYear: 1985,
    birthMonth: 4,
    activityLevel: 'normal',
    goalWeightKg: 65,
    weeklyPacePercent: 0.5,
    createdAt: 0,
    updatedAt: 0,
  }

  it('渡した体重と、その日の年齢で計算する', () => {
    const now = new Date(2026, 11, 7)
    const expected = calcEnergyPlan({
      sex: 'male',
      weightKg: 71.8,
      heightCm: 170,
      age: 41,
      goalWeightKg: 65,
      activityLevel: 'normal',
      weeklyPacePercent: 0.5,
    }).targetKcal
    expect(targetKcalFor(profile, 71.8, now)).toBe(expected)
  })

  it('体重が減ると目安も下がる', () => {
    const now = new Date(2026, 11, 7)
    expect(targetKcalFor(profile, 70, now)).toBeLessThan(targetKcalFor(profile, 72, now))
  })

  it('誕生月の前後で年齢が変わる', () => {
    expect(targetKcalFor(profile, 72, new Date(2026, 2, 31))).toBeGreaterThan(
      targetKcalFor(profile, 72, new Date(2026, 3, 1)),
    )
  })
})
