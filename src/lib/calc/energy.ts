import type { ActivityLevel, Sex, WeeklyPacePercent } from '../types'
import { MAX_WEEKLY_PACE_PERCENT } from './safety'

/** 体脂肪1kgを減らすのに必要とされるエネルギー（kcal） */
export const KCAL_PER_KG = 7200

/** 身体活動レベル（日本人の食事摂取基準の3段階） */
export const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  low: 1.5,
  normal: 1.75,
  high: 2.0,
}

/** 生まれた年と月から、その時点の年齢を求める（誕生日は月の1日とみなす） */
export function ageAt(birthYear: number, birthMonth: number, now: Date): number {
  let age = now.getFullYear() - birthYear
  if (now.getMonth() + 1 < birthMonth) age -= 1
  return age
}

interface BmrInput {
  sex: Sex
  weightKg: number
  heightCm: number
  age: number
}

/** 基礎代謝量（Mifflin-St Jeor 式）kcal/日 */
export function calcBmr({ sex, weightKg, heightCm, age }: BmrInput): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age
  return sex === 'male' ? base + 5 : base - 161
}

export interface EnergyPlanInput extends BmrInput {
  goalWeightKg: number
  activityLevel: ActivityLevel
  weeklyPacePercent: WeeklyPacePercent
}

export interface EnergyPlan {
  /** 基礎代謝量 */
  bmr: number
  /** 1日の消費カロリーの推定（基礎代謝 × 活動係数） */
  tdee: number
  /** 選んだペースでの1週間の減量（kg） */
  plannedWeeklyLossKg: number
  /** 1日の目安摂取カロリー（整数。基礎代謝を下回らない） */
  targetKcal: number
  /** 基礎代謝を下回らないように目安を引き上げたか */
  adjustedToBmr: boolean
  /** 実際の1日あたりの減らす量（kcal） */
  dailyDeficitKcal: number
  /** 実際の目安で見込まれる1週間の減量（kg） */
  effectiveWeeklyLossKg: number
}

/** 目安摂取カロリーを計算する */
export function calcEnergyPlan(input: EnergyPlanInput): EnergyPlan {
  const bmr = calcBmr(input)
  const tdee = bmr * ACTIVITY_FACTORS[input.activityLevel]

  // 目標に届いていれば減らさない。ペースは上限1%を超えないようにする
  const pace = Math.min(input.weeklyPacePercent, MAX_WEEKLY_PACE_PERCENT)
  const plannedWeeklyLossKg =
    input.weightKg > input.goalWeightKg ? (input.weightKg * pace) / 100 : 0
  const plannedDeficit = (plannedWeeklyLossKg * KCAL_PER_KG) / 7

  // 目安は基礎代謝を下回らない
  const floor = Math.ceil(bmr)
  const raw = Math.round(tdee - plannedDeficit)
  const targetKcal = Math.max(raw, floor)
  const dailyDeficitKcal = Math.max(0, tdee - targetKcal)

  return {
    bmr,
    tdee,
    plannedWeeklyLossKg,
    targetKcal,
    adjustedToBmr: raw < floor,
    dailyDeficitKcal,
    effectiveWeeklyLossKg: (dailyDeficitKcal * 7) / KCAL_PER_KG,
  }
}
