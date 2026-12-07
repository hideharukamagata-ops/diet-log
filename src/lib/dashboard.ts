import { ageAt, calcEnergyPlan } from './calc/energy'
import { movingAverageAt, remainingToGoalKg, toDateMap, TREND_DAYS } from './calc/trend'
import type { DateKey } from './date'
import { roundTo1 } from './number'
import type { Profile } from './types'
import type { WeightPoint } from './weight'

export interface CalorieSummary {
  intakeKcal: number
  targetKcal: number
  /** 目安以内なら under、超えたら over */
  status: 'under' | 'over'
  /** under なら目安までの残り、over なら超えた分（どちらも0以上） */
  amountKcal: number
  /** 目安に対する割合（グラフの棒用。0〜1に収める） */
  ratio: number
}

/** 今日の摂取カロリーと目安の比較 */
export function summarizeCalories(intakeKcal: number, targetKcal: number): CalorieSummary {
  const over = intakeKcal > targetKcal
  return {
    intakeKcal,
    targetKcal,
    status: over ? 'over' : 'under',
    amountKcal: Math.abs(targetKcal - intakeKcal),
    ratio: targetKcal > 0 ? Math.min(1, intakeKcal / targetKcal) : 0,
  }
}

/**
 * いまの体重の目安。
 * 直近7日間に記録があれば7日平均（trend）、なければ一番新しい記録（latest）。
 */
export type WeightBasis =
  | { kind: 'trend'; kg: number }
  | { kind: 'latest'; kg: number; date: DateKey }

export interface WeightSummary {
  basis: WeightBasis | null
  /** 今日の記録（なければ null） */
  todayKg: number | null
  goalKg: number
  /** 目標までの残り（basis から計算。basis がなければ null） */
  remainingKg: number | null
}

export function summarizeWeight(
  entries: readonly WeightPoint[],
  goalKg: number,
  today: DateKey,
): WeightSummary {
  const byDate = toDateMap(entries)
  const average = movingAverageAt(byDate, today, TREND_DAYS)
  let basis: WeightBasis | null = null
  if (average !== null) {
    basis = { kind: 'trend', kg: roundTo1(average) }
  } else {
    const latest = entries
      .filter((e) => e.date <= today)
      .sort((a, b) => (a.date < b.date ? 1 : -1))[0]
    if (latest) basis = { kind: 'latest', kg: latest.weightKg, date: latest.date }
  }
  return {
    basis,
    todayKg: byDate.get(today) ?? null,
    goalKg,
    remainingKg: basis === null ? null : remainingToGoalKg(basis.kg, goalKg),
  }
}

/**
 * 今日の目安摂取カロリー。
 * 体重が減るのに合わせて、いまの体重の目安（7日平均）から毎日計算し直す。
 */
export function targetKcalFor(profile: Profile, weightKg: number, now: Date): number {
  return calcEnergyPlan({
    sex: profile.sex,
    weightKg,
    heightCm: profile.heightCm,
    age: ageAt(profile.birthYear, profile.birthMonth, now),
    goalWeightKg: profile.goalWeightKg,
    activityLevel: profile.activityLevel,
    weeklyPacePercent: profile.weeklyPacePercent,
  }).targetKcal
}
