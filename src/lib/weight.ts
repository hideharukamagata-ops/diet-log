import type { DateKey } from './date'
import { parseDecimal, roundTo1 } from './number'
import { PROFILE_LIMITS } from './profileForm'

export interface WeightPoint {
  date: DateKey
  weightKg: number
}

export const WEIGHT_STEP_KG = 0.1

/**
 * 体重の入力欄に最初から入れておく値。
 * その日の記録があればその値、なければその日より前で一番新しい記録（前回の値）。
 * それもなければ一番新しい記録。記録がひとつもなければ null。
 */
export function initialWeightFor(date: DateKey, entries: readonly WeightPoint[]): number | null {
  const sameDay = entries.find((e) => e.date === date)
  if (sameDay) return sameDay.weightKg
  const before = entries
    .filter((e) => e.date < date)
    .sort((a, b) => (a.date < b.date ? 1 : -1))[0]
  if (before) return before.weightKg
  const latest = [...entries].sort((a, b) => (a.date < b.date ? 1 : -1))[0]
  return latest ? latest.weightKg : null
}

/** ±ボタン用: 0.1kg 単位で増減し、入力できる範囲に収める */
export function stepWeight(value: number, delta: number): number {
  const { min, max } = PROFILE_LIMITS.weightKg
  return Math.min(max, Math.max(min, roundTo1(value + delta)))
}

export type WeightInputResult = { ok: true; value: number } | { ok: false; error: string }

/** 体重の入力欄の文字をチェックして、0.1kg 単位の数値にする */
export function parseWeightInput(input: string): WeightInputResult {
  const { min, max } = PROFILE_LIMITS.weightKg
  if (input.trim() === '') return { ok: false, error: '体重を入力してください' }
  const value = parseDecimal(input)
  if (value === null || value < min || value > max)
    return { ok: false, error: `${min}〜${max}kg の範囲で入力してください` }
  return { ok: true, value: roundTo1(value) }
}

export interface WeightWithDiff extends WeightPoint {
  /** 1つ前（それより古い）の記録との差。最初の記録は null */
  diffKg: number | null
}

/** 新しい順に並べ、1つ前の記録との差をつける */
export function withDiffs(entries: readonly WeightPoint[]): WeightWithDiff[] {
  const desc = [...entries].sort((a, b) => (a.date < b.date ? 1 : -1))
  return desc.map((entry, i) => {
    const previous = desc[i + 1]
    return {
      ...entry,
      diffKg: previous ? roundTo1(entry.weightKg - previous.weightKg) : null,
    }
  })
}

/** 差の表示: 「+0.3」「−0.4」「±0.0」（kg は表示側でつける） */
export function formatDiff(diffKg: number): string {
  const rounded = roundTo1(diffKg)
  if (rounded === 0) return '±0.0'
  return rounded > 0 ? `+${rounded.toFixed(1)}` : `−${Math.abs(rounded).toFixed(1)}`
}
