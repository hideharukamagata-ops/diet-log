import { useEffect, useState } from 'react'

export interface ChartColors {
  trend: string
  daily: string
  goal: string
  grid: string
  ink: string
  inkSub: string
  surface: string
}

/** CSS 変数からグラフの色を読む（ライト/ダークで切り替わる） */
function readColors(): ChartColors {
  const style = getComputedStyle(document.documentElement)
  const v = (name: string) => style.getPropertyValue(name).trim()
  return {
    trend: v('--chart-trend'),
    daily: v('--chart-daily'),
    goal: v('--chart-goal'),
    grid: v('--chart-grid'),
    ink: v('--color-ink'),
    inkSub: v('--color-ink-sub'),
    surface: v('--color-surface'),
  }
}

/** グラフの色。iPhone のダークモードの切り替えにもついていく */
export function useChartColors(): ChartColors {
  const [colors, setColors] = useState(readColors)

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const update = () => setColors(readColors())
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  return colors
}
