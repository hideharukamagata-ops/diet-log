import { describe, expect, it } from 'vitest'
import {
  buildTrendSeries,
  movingAverageAt,
  remainingToGoalKg,
  toDateMap,
  weightAxisFor,
} from './trend'

const w = (date: string, weightKg: number) => ({ date, weightKg })

describe('movingAverageAt', () => {
  it('その日を含む過去7日間の記録を平均する', () => {
    const map = toDateMap([w('2026-12-01', 70), w('2026-12-04', 71), w('2026-12-07', 72)])
    expect(movingAverageAt(map, '2026-12-07')).toBeCloseTo(71)
  })

  it('記録がない日は飛ばす（数に入れない）', () => {
    const map = toDateMap([w('2026-12-07', 72)])
    expect(movingAverageAt(map, '2026-12-07')).toBe(72)
  })

  it('8日前の記録は入らない（7日ちょうどまで）', () => {
    const map = toDateMap([w('2026-11-30', 80), w('2026-12-01', 70)])
    // 12/7 から数えて7日間は 12/1〜12/7
    expect(movingAverageAt(map, '2026-12-07')).toBe(70)
    expect(movingAverageAt(map, '2026-12-06')).toBe(75)
  })

  it('期間内に記録がなければ null', () => {
    const map = toDateMap([w('2026-11-01', 70)])
    expect(movingAverageAt(map, '2026-12-07')).toBeNull()
  })

  it('月や年をまたいでも数える', () => {
    const map = toDateMap([w('2025-12-29', 70), w('2026-01-02', 72)])
    expect(movingAverageAt(map, '2026-01-02')).toBe(71)
  })
})

describe('buildTrendSeries', () => {
  it('今日までの30日分を古い順に並べる', () => {
    const series = buildTrendSeries([], '2026-12-07')
    expect(series).toHaveLength(30)
    expect(series[0].date).toBe('2026-11-08')
    expect(series.at(-1)?.date).toBe('2026-12-07')
  })

  it('毎日の値と7日平均を入れる。記録がない日の毎日の値は null', () => {
    const series = buildTrendSeries([w('2026-12-05', 71), w('2026-12-07', 72)], '2026-12-07', 3)
    expect(series).toEqual([
      { date: '2026-12-05', dailyKg: 71, averageKg: 71 },
      { date: '2026-12-06', dailyKg: null, averageKg: 71 },
      { date: '2026-12-07', dailyKg: 72, averageKg: 71.5 },
    ])
  })

  it('期間の最初の日の平均にも、期間より前の記録を使う', () => {
    const series = buildTrendSeries([w('2026-12-01', 70), w('2026-12-05', 72)], '2026-12-07', 3)
    expect(series[0]).toEqual({ date: '2026-12-05', dailyKg: 72, averageKg: 71 })
  })

  it('記録が7日以上あいた日は平均も null（線が切れる）', () => {
    const series = buildTrendSeries([w('2026-11-20', 70)], '2026-12-07', 30)
    const nov27 = series.find((p) => p.date === '2026-11-27')
    const nov26 = series.find((p) => p.date === '2026-11-26')
    expect(nov26?.averageKg).toBe(70)
    expect(nov27?.averageKg).toBeNull()
  })

  it('平均は小数第2位までに丸める', () => {
    const series = buildTrendSeries(
      [w('2026-12-05', 70), w('2026-12-06', 70), w('2026-12-07', 70.1)],
      '2026-12-07',
      1,
    )
    expect(series[0].averageKg).toBe(70.03)
  })
})

describe('remainingToGoalKg', () => {
  it('目標までの残りを小数第1位で返す', () => {
    expect(remainingToGoalKg(71.84, 65)).toBe(6.8)
  })

  it('目標ちょうど・目標より軽いときは 0', () => {
    expect(remainingToGoalKg(65, 65)).toBe(0)
    expect(remainingToGoalKg(64.2, 65)).toBe(0)
  })
})

describe('weightAxisFor', () => {
  const point = (dailyKg: number | null, averageKg: number | null = dailyKg) => ({
    date: '2026-12-07',
    dailyKg,
    averageKg,
  })

  it('記録がなければ null', () => {
    expect(weightAxisFor([point(null)], 65)).toBeNull()
  })

  it('記録の上下に余白をとり、整数 kg で区切る', () => {
    const axis = weightAxisFor([point(72.3), point(71.6, 71.9)], 60)
    expect(axis).toEqual({ min: 71, max: 73, ticks: [71, 72, 73], showGoal: false })
  })

  it('目標が記録から2kg以内なら、目標も範囲に入れる', () => {
    const axis = weightAxisFor([point(66.5)], 65)
    expect(axis?.showGoal).toBe(true)
    expect(axis?.min).toBe(64)
    expect(axis?.max).toBe(67)
  })

  it('目標がちょうど2kg下なら入れる。それより離れたら入れない', () => {
    expect(weightAxisFor([point(67)], 65)?.showGoal).toBe(true)
    expect(weightAxisFor([point(67.1)], 65)?.showGoal).toBe(false)
  })

  it('範囲が広いときは目盛りを5本以下に間引き、上端も目盛りにそろえる', () => {
    const axis = weightAxisFor([point(80), point(70)], 60)
    expect(axis?.ticks.length).toBeLessThanOrEqual(5)
    expect(axis?.ticks[0]).toBe(axis?.min)
    expect(axis?.ticks.at(-1)).toBe(axis?.max)
    expect(axis!.max).toBeGreaterThanOrEqual(81)
  })
})
