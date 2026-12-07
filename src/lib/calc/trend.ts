import { addDays, type DateKey } from '../date'
import { roundTo1 } from '../number'
import type { WeightPoint } from '../weight'

/** 移動平均をとる日数 */
export const TREND_DAYS = 7

/** ホームのグラフに出す日数 */
export const CHART_DAYS = 30

/**
 * その日を含む過去 days 日間にある記録の平均（kg）。
 * 記録がない日は飛ばす。期間内に記録がひとつもなければ null。
 */
export function movingAverageAt(
  byDate: ReadonlyMap<DateKey, number>,
  date: DateKey,
  days: number = TREND_DAYS,
): number | null {
  let sum = 0
  let count = 0
  for (let i = 0; i < days; i++) {
    const kg = byDate.get(addDays(date, -i))
    if (kg !== undefined) {
      sum += kg
      count += 1
    }
  }
  return count === 0 ? null : sum / count
}

export interface TrendPoint {
  date: DateKey
  /** その日の記録（なければ null） */
  dailyKg: number | null
  /** 7日移動平均（小数第2位まで。期間内に記録がなければ null） */
  averageKg: number | null
}

/** 日付ごとに引けるようにする */
export function toDateMap(entries: readonly WeightPoint[]): Map<DateKey, number> {
  return new Map(entries.map((e) => [e.date, e.weightKg]))
}

/**
 * グラフ用の系列。today までの days 日分を古い順に並べる。
 * 期間の最初のほうの平均も、期間より前の記録を使って計算する。
 */
export function buildTrendSeries(
  entries: readonly WeightPoint[],
  today: DateKey,
  days: number = CHART_DAYS,
): TrendPoint[] {
  const byDate = toDateMap(entries)
  const series: TrendPoint[] = []
  for (let i = days - 1; i >= 0; i--) {
    const date = addDays(today, -i)
    const average = movingAverageAt(byDate, date)
    series.push({
      date,
      dailyKg: byDate.get(date) ?? null,
      averageKg: average === null ? null : Math.round(average * 100) / 100,
    })
  }
  return series
}

/** 目標までの残り（kg、小数第1位）。目標に届いていれば 0 */
export function remainingToGoalKg(currentKg: number, goalKg: number): number {
  return Math.max(0, roundTo1(currentKg - goalKg))
}

export interface WeightAxis {
  min: number
  max: number
  ticks: number[]
  /** 目標の線をグラフに入れるか（記録から離れすぎていると、線が見づらくなるため入れない） */
  showGoal: boolean
}

/** 目標の線を入れるのは、記録の範囲からこの kg 以内のときだけ */
export const GOAL_LINE_REACH_KG = 2

/**
 * グラフの縦軸（kg）の範囲と目盛り。整数 kg で区切り、目盛りは5本以下にする。
 * 記録がなければ null。
 */
export function weightAxisFor(series: readonly TrendPoint[], goalKg: number): WeightAxis | null {
  const values = series
    .flatMap((p) => [p.dailyKg, p.averageKg])
    .filter((v): v is number => v !== null)
  if (values.length === 0) return null
  let lo = Math.min(...values)
  let hi = Math.max(...values)
  const showGoal = goalKg >= lo - GOAL_LINE_REACH_KG && goalKg <= hi + GOAL_LINE_REACH_KG
  if (showGoal) {
    lo = Math.min(lo, goalKg)
    hi = Math.max(hi, goalKg)
  }
  const min = Math.floor(lo - 0.5)
  let max = Math.ceil(hi + 0.5)
  const step = Math.max(1, Math.ceil((max - min) / 4))
  // 目盛りがちょうど上端にくるように、上端をそろえる
  max = min + step * Math.ceil((max - min) / step)
  const ticks: number[] = []
  for (let t = min; t <= max; t += step) ticks.push(t)
  return { min, max, ticks, showGoal }
}
