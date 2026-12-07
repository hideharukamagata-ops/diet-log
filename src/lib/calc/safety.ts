import type { WeeklyPacePercent } from '../types'

/** 目標体重のBMIの下限（これ未満は「低体重」） */
export const MIN_BMI = 18.5

/** 減量ペースの上限: 1週間に体重の1%まで */
export const MAX_WEEKLY_PACE_PERCENT = 1

/** 選べる減量ペース（すべて上限以下） */
export const PACE_OPTIONS: readonly WeeklyPacePercent[] = [0.25, 0.5, 0.75, 1]

/** BMI = 体重kg ÷ (身長m)² */
export function calcBmi(weightKg: number, heightCm: number): number {
  const m = heightCm / 100
  return weightKg / (m * m)
}

/** BMI 18.5 になる体重を 0.1kg 単位で切り上げた値（目標体重はこれ以上） */
export function minGoalWeightKg(heightCm: number): number {
  const m = heightCm / 100
  // 小数の誤差で 53.5 が 53.6 にならないよう、わずかに引いてから切り上げる
  return Math.ceil(MIN_BMI * m * m * 10 - 1e-9) / 10
}

/** 目標体重が BMI 18.5 以上か */
export function isGoalBmiSafe(goalWeightKg: number, heightCm: number): boolean {
  return Math.round(goalWeightKg * 10) >= Math.round(minGoalWeightKg(heightCm) * 10)
}

/** 選べる減量ペースのどれかで、上限以下か */
export function isPaceAllowed(pace: number): pace is WeeklyPacePercent {
  return (PACE_OPTIONS as readonly number[]).includes(pace) && pace <= MAX_WEEKLY_PACE_PERCENT
}
