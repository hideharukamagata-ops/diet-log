/**
 * 目標体重に届く時期の目安を求める。
 * 体重が減るにつれて1週間の減量も同じ割合で小さくなるとみなす（毎日の再計算に合わせる）。
 * 届かない条件（目標が今以上、減量ペースが0）のときは null。
 */
export function estimateGoalDate(
  now: Date,
  currentWeightKg: number,
  goalWeightKg: number,
  weeklyLossKg: number,
): Date | null {
  if (goalWeightKg >= currentWeightKg || weeklyLossKg <= 0) return null
  const rate = weeklyLossKg / currentWeightKg
  if (rate >= 1) return null
  const weeks = Math.ceil(Math.log(goalWeightKg / currentWeightKg) / Math.log(1 - rate))
  const date = new Date(now)
  date.setDate(date.getDate() + weeks * 7)
  return date
}

/** 「2027年5月」の形にする */
export function formatYearMonth(date: Date): string {
  return `${date.getFullYear()}年${date.getMonth() + 1}月`
}
