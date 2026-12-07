import { AddToHomeCard } from '../../components/AddToHomeCard'
import type { TabId } from '../../components/TabBar'
import { exportReminder, type ExportReminder } from '../../lib/backup'
import { buildTrendSeries, weightAxisFor, type TrendPoint } from '../../lib/calc/trend'
import {
  summarizeCalories,
  summarizeWeight,
  targetKcalFor,
  type WeightSummary,
} from '../../lib/dashboard'
import { formatMonthDay, parseDateKey, todayKey, type DateKey } from '../../lib/date'
import { formatKcal, sumKcal } from '../../lib/meal'
import { getExportStatus } from '../../lib/dataRepo'
import { listMealsByDate } from '../../lib/mealRepo'
import { getProfile } from '../../lib/profileRepo'
import type { Profile } from '../../lib/types'
import { useLiveQuery } from '../../lib/useLiveQuery'
import { listWeights } from '../../lib/weightRepo'
import type { SettingsPage } from '../settings/settingsPage'
import { WeightTrendChart } from './WeightTrendChart'

interface Props {
  onNavigate: (tab: TabId, settingsPage?: SettingsPage) => void
}

const kg = (value: number) => value.toFixed(1)

/** ホーム: 今日のカロリーと、体重の7日平均のトレンド */
export function HomeScreen({ onNavigate }: Props) {
  const today = todayKey()
  const data = useLiveQuery(
    async () => ({
      profile: await getProfile(),
      weights: await listWeights(),
      meals: await listMealsByDate(today),
      exportStatus: await getExportStatus(),
    }),
    [today],
  )

  if (data.status !== 'ready' || data.value.profile === null) {
    return (
      <section className="screen">
        <h1 className="screen__title">ホーム</h1>
      </section>
    )
  }

  const { profile, weights, meals, exportStatus } = data.value
  const weight = summarizeWeight(weights, profile.goalWeightKg, today)
  const series = buildTrendSeries(weights, today)
  const reminder = exportReminder(
    exportStatus.lastExportAt,
    exportStatus.firstUsedAt,
    parseDateKey(today),
  )

  return (
    <section className="screen">
      <h1 className="screen__title">ホーム</h1>
      <p className="home__date">{formatMonthDay(today, today)}</p>

      <AddToHomeCard hasData />

      {reminder.show && (
        <ExportReminderCard reminder={reminder} onOpen={() => onNavigate('settings', 'backup')} />
      )}

      <CalorieCard
        today={today}
        profile={profile}
        weight={weight}
        intakeKcal={sumKcal(meals)}
        onRecord={() => onNavigate('meal')}
      />
      <WeightCard
        weight={weight}
        series={series}
        today={today}
        onRecord={() => onNavigate('weight')}
      />
    </section>
  )
}

/** 書き出しのお知らせ（前回から7日以上たったとき）。責めずに、やさしく */
function ExportReminderCard({
  reminder,
  onOpen,
}: {
  reminder: Extract<ExportReminder, { show: true }>
  onOpen: () => void
}) {
  return (
    <section className="export-reminder" aria-label="データの書き出しのお知らせ">
      <p className="export-reminder__text">
        {reminder.neverExported ? (
          'まだデータを書き出していません。'
        ) : (
          <>
            前回の書き出しから <span className="number">{reminder.days}</span> 日たちました。
          </>
        )}
        機種変更や故障に備えて、書き出しておくと安心です。
      </p>
      <button type="button" className="button button--secondary export-reminder__button" onClick={onOpen}>
        データを書き出す
      </button>
    </section>
  )
}

interface CalorieCardProps {
  today: DateKey
  profile: Profile
  weight: WeightSummary
  intakeKcal: number
  onRecord: () => void
}

function CalorieCard({ today, profile, weight, intakeKcal, onRecord }: CalorieCardProps) {
  // 目安は、いまの体重の目安（7日平均）から毎日計算し直す（年齢は今日の日付で求める）
  const target = weight.basis ? targetKcalFor(profile, weight.basis.kg, parseDateKey(today)) : null
  const summary = target === null ? null : summarizeCalories(intakeKcal, target)

  return (
    <section className="card home-card" aria-labelledby="home-kcal-title">
      <h2 id="home-kcal-title" className="home-card__title">
        今日の食事
      </h2>

      {summary === null ? (
        <p className="home-card__note">
          食べた量 <span className="number">{formatKcal(intakeKcal)}</span> kcal。
          体重を記録すると、目安のカロリーを計算できます。
        </p>
      ) : (
        <>
          <p className="kcal-status" data-status={summary.status}>
            {summary.status === 'under' ? (
              <>
                あと<span className="kcal-status__value number">{formatKcal(summary.amountKcal)}</span>
                kcal
              </>
            ) : (
              <>
                今日は<span className="kcal-status__value number">{formatKcal(summary.amountKcal)}</span>
                kcal 多めでした
              </>
            )}
          </p>
          <div className="kcal-meter" aria-hidden="true">
            <div className="kcal-meter__fill" style={{ width: `${summary.ratio * 100}%` }} />
          </div>
          <p className="kcal-breakdown">
            <span>
              食べた量 <span className="number">{formatKcal(summary.intakeKcal)}</span> kcal
            </span>
            <span>
              目安 <span className="number">{formatKcal(summary.targetKcal)}</span> kcal
            </span>
          </p>
        </>
      )}

      <button type="button" className="button button--secondary home-card__button" onClick={onRecord}>
        食事を記録
      </button>
    </section>
  )
}

interface WeightCardProps {
  weight: WeightSummary
  series: TrendPoint[]
  today: DateKey
  onRecord: () => void
}

function WeightCard({ weight, series, today, onRecord }: WeightCardProps) {
  const axis = weightAxisFor(series, weight.goalKg)
  const recordedDays = series.filter((p) => p.dailyKg !== null).length
  const { basis } = weight

  return (
    <section className="card home-card" aria-labelledby="home-weight-title">
      <h2 id="home-weight-title" className="home-card__title">
        体重のトレンド
      </h2>

      {basis === null ? (
        <p className="home-card__note">体重の記録がまだありません。</p>
      ) : (
        <>
          <p className="trend-hero">
            <span className="trend-hero__label">
              {basis.kind === 'trend' ? '7日平均' : `最新の記録（${formatMonthDay(basis.date, today)}）`}
            </span>
            <span className="trend-hero__value">
              <span className="number">{kg(basis.kg)}</span>
              <span className="trend-hero__unit">kg</span>
            </span>
          </p>
          <p className="trend-goal">
            {weight.remainingKg === 0 ? (
              <>
                目標の <span className="number">{kg(weight.goalKg)}</span> kg に届いています
              </>
            ) : (
              <>
                目標 <span className="number">{kg(weight.goalKg)}</span> kg まで あと{' '}
                <span className="number trend-goal__remaining">{kg(weight.remainingKg ?? 0)}</span> kg
              </>
            )}
          </p>
          {basis.kind === 'latest' && (
            <p className="home-card__note">直近7日間の記録がないため、最新の記録を表示しています。</p>
          )}
        </>
      )}

      {axis && (
        <>
          <WeightTrendChart series={series} axis={axis} goalKg={weight.goalKg} today={today} />
          <ul className="trend-legend">
            <li>
              <span className="trend-legend__key trend-legend__key--trend" aria-hidden="true" />
              7日平均
            </li>
            <li>
              <span className="trend-legend__key trend-legend__key--daily" aria-hidden="true" />
              毎日の記録
            </li>
            {axis.showGoal && (
              <li>
                <span className="trend-legend__key trend-legend__key--goal" aria-hidden="true" />
                目標
              </li>
            )}
          </ul>
          {recordedDays < 2 && (
            <p className="home-card__note">記録が増えると、7日平均の線が伸びていきます。</p>
          )}
          <TrendTable series={series} today={today} />
        </>
      )}

      <p className="trend-today">
        {weight.todayKg === null ? (
          '今日の体重はまだ記録していません'
        ) : (
          <>
            今日の記録 <span className="number">{kg(weight.todayKg)}</span> kg
          </>
        )}
      </p>
      <button type="button" className="button button--secondary home-card__button" onClick={onRecord}>
        体重を記録
      </button>
    </section>
  )
}

/** グラフの数値を表でも見られるようにする（新しい順。記録のある日だけ） */
function TrendTable({ series, today }: { series: TrendPoint[]; today: DateKey }) {
  const rows = series.filter((p) => p.dailyKg !== null).reverse()
  if (rows.length === 0) return null
  return (
    <details className="trend-table">
      <summary className="trend-table__summary">表で見る（過去30日）</summary>
      <table>
        <thead>
          <tr>
            <th scope="col">日付</th>
            <th scope="col">記録</th>
            <th scope="col">7日平均</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p.date}>
              <th scope="row">{formatMonthDay(p.date, today)}</th>
              <td className="number">{kg(p.dailyKg ?? 0)}</td>
              <td className="number">{p.averageKg === null ? '—' : kg(p.averageKg)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  )
}
