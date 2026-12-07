import { describe, expect, it } from 'vitest'
import { formatKcal, groupByMealType, mealTypeForTime, parseMealInput, sumKcal } from './meal'
import type { MealEntry } from './types'

const at = (h: number, m: number) => new Date(2026, 11, 7, h, m)

describe('mealTypeForTime（時刻から区分を選ぶ）', () => {
  it('4:00〜9:59 は朝', () => {
    expect(mealTypeForTime(at(4, 0))).toBe('breakfast')
    expect(mealTypeForTime(at(9, 59))).toBe('breakfast')
  })

  it('10:00〜14:59 は昼', () => {
    expect(mealTypeForTime(at(10, 0))).toBe('lunch')
    expect(mealTypeForTime(at(14, 59))).toBe('lunch')
  })

  it('15:00〜20:59 は夕', () => {
    expect(mealTypeForTime(at(15, 0))).toBe('dinner')
    expect(mealTypeForTime(at(20, 59))).toBe('dinner')
  })

  it('21:00〜翌3:59 は間食', () => {
    expect(mealTypeForTime(at(21, 0))).toBe('snack')
    expect(mealTypeForTime(at(0, 0))).toBe('snack')
    expect(mealTypeForTime(at(3, 59))).toBe('snack')
  })
})

describe('parseMealInput', () => {
  it('前後の空白を取り、kcal は整数にする', () => {
    expect(parseMealInput({ name: ' ご飯 ', kcal: '250.4' })).toEqual({
      ok: true,
      value: { name: 'ご飯', kcal: 250 },
    })
  })

  it('全角数字の kcal も読める', () => {
    expect(parseMealInput({ name: '唐揚げ', kcal: '３８０' })).toEqual({
      ok: true,
      value: { name: '唐揚げ', kcal: 380 },
    })
  })

  it('0kcal（お茶など）も記録できる', () => {
    expect(parseMealInput({ name: '緑茶', kcal: '0' }).ok).toBe(true)
  })

  it('空のときはそれぞれにメッセージ', () => {
    const result = parseMealInput({ name: '  ', kcal: '' })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.errors.name).toBe('品名を入力してください')
      expect(result.errors.kcal).toBe('カロリーを入力してください')
    }
  })

  it('品名は40文字まで', () => {
    expect(parseMealInput({ name: 'あ'.repeat(40), kcal: '100' }).ok).toBe(true)
    expect(parseMealInput({ name: 'あ'.repeat(41), kcal: '100' }).ok).toBe(false)
  })

  it('kcal は 0〜5,000 の範囲', () => {
    expect(parseMealInput({ name: 'x', kcal: '5000' }).ok).toBe(true)
    expect(parseMealInput({ name: 'x', kcal: '5001' }).ok).toBe(false)
    expect(parseMealInput({ name: 'x', kcal: '-1' }).ok).toBe(false)
    expect(parseMealInput({ name: 'x', kcal: 'たくさん' }).ok).toBe(false)
  })
})

const meal = (id: number, mealType: MealEntry['mealType'], kcal: number, createdAt: number): MealEntry => ({
  id,
  date: '2026-12-07',
  mealType,
  name: `品${id}`,
  kcal,
  source: 'manual',
  createdAt,
})

describe('sumKcal / groupByMealType', () => {
  const meals = [
    meal(1, 'dinner', 600, 30),
    meal(2, 'breakfast', 250, 10),
    meal(3, 'breakfast', 80, 5),
    meal(4, 'snack', 150, 40),
  ]

  it('合計を出す', () => {
    expect(sumKcal(meals)).toBe(1080)
    expect(sumKcal([])).toBe(0)
  })

  it('朝・昼・夕・間食の順にまとめ、記録のない区分は出さない', () => {
    const groups = groupByMealType(meals)
    expect(groups.map((g) => [g.mealType, g.totalKcal])).toEqual([
      ['breakfast', 330],
      ['dinner', 600],
      ['snack', 150],
    ])
  })

  it('区分の中は記録した順', () => {
    expect(groupByMealType(meals)[0].meals.map((m) => m.id)).toEqual([3, 2])
  })
})

describe('formatKcal', () => {
  it('3桁ごとにカンマ', () => {
    expect(formatKcal(1234)).toBe('1,234')
    expect(formatKcal(0)).toBe('0')
  })
})
