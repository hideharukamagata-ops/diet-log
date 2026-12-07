import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { TrendPoint, WeightAxis } from '../../lib/calc/trend'
import { addDays, formatMonthDay, parseDateKey, type DateKey } from '../../lib/date'
import { useChartColors } from './useChartColors'

interface Props {
  series: TrendPoint[]
  axis: WeightAxis
  goalKg: number
  today: DateKey
}

const CHART_HEIGHT = 200

/** 「11/9」の形。今日は「今日」 */
function shortDate(key: DateKey, today: DateKey): string {
  if (key === today) return '今日'
  const d = parseDateKey(key)
  return `${d.getMonth() + 1}/${d.getDate()}`
}

/**
 * 体重の30日グラフ。
 * 7日平均を太い線で目立たせ、毎日の値は薄い点で後ろに置く。目標は細い破線。
 */
export function WeightTrendChart({ series, axis, goalKg, today }: Props) {
  const colors = useChartColors()
  // 1週間ごとの目盛り（今日を右端に）
  const xTicks = [28, 21, 14, 7, 0].map((n) => addDays(today, -n))

  return (
    <div className="trend-chart">
      <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
        <LineChart data={series} margin={{ top: 8, right: 18, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke={colors.grid} strokeWidth={1} />
          <XAxis
            dataKey="date"
            ticks={xTicks}
            tickFormatter={(key: DateKey) => shortDate(key, today)}
            interval={0}
            tickLine={false}
            axisLine={{ stroke: colors.grid }}
            tick={{ fill: colors.inkSub, fontSize: 12 }}
            tickMargin={6}
          />
          <YAxis
            domain={[axis.min, axis.max]}
            ticks={axis.ticks}
            allowDataOverflow
            width={32}
            tickLine={false}
            axisLine={false}
            tick={{ fill: colors.inkSub, fontSize: 12 }}
          />
          {axis.showGoal && (
            <ReferenceLine
              y={goalKg}
              stroke={colors.goal}
              strokeWidth={1.5}
              strokeDasharray="5 4"
              ifOverflow="extendDomain"
            />
          )}
          <Tooltip
            content={({ active, payload }) => (
              <TrendTooltip active={active} payload={payload} today={today} />
            )}
            cursor={{ stroke: colors.inkSub, strokeWidth: 1 }}
            isAnimationActive={false}
          />
          {/* 毎日の値: 線なしの薄い点 */}
          <Line
            dataKey="dailyKg"
            name="毎日の記録"
            stroke="none"
            isAnimationActive={false}
            dot={{ r: 4, fill: colors.daily, stroke: colors.surface, strokeWidth: 1.5 }}
            activeDot={{ r: 5, fill: colors.daily, stroke: colors.surface, strokeWidth: 2 }}
          />
          {/* 7日平均: 太い線（記録が7日以上あいた所は切れる） */}
          <Line
            dataKey="averageKg"
            name="7日平均"
            type="monotone"
            stroke={colors.trend}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
            dot={false}
            activeDot={{ r: 5, fill: colors.trend, stroke: colors.surface, strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

/** グラフに触れたときの吹き出し（値を先に、名前はあとに） */
interface TooltipProps {
  active?: boolean
  payload?: ReadonlyArray<{ payload?: unknown }>
  today: DateKey
}

function TrendTooltip({ active, payload, today }: TooltipProps) {
  const point = payload?.[0]?.payload as TrendPoint | undefined
  if (!active || !point) return null
  return (
    <div className="trend-tooltip">
      <p className="trend-tooltip__date">{formatMonthDay(point.date, today)}</p>
      <p className="trend-tooltip__row">
        <span className="trend-tooltip__key trend-tooltip__key--trend" aria-hidden="true" />
        <span className="trend-tooltip__value number">
          {point.averageKg === null ? '—' : point.averageKg.toFixed(1)}
        </span>
        <span className="trend-tooltip__name">7日平均</span>
      </p>
      <p className="trend-tooltip__row">
        <span className="trend-tooltip__key trend-tooltip__key--daily" aria-hidden="true" />
        <span className="trend-tooltip__value number">
          {point.dailyKg === null ? '—' : point.dailyKg.toFixed(1)}
        </span>
        <span className="trend-tooltip__name">記録</span>
      </p>
    </div>
  )
}
