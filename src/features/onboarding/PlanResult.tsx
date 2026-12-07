import { ageAt, calcEnergyPlan } from '../../lib/calc/energy'
import { estimateGoalDate, formatYearMonth } from '../../lib/calc/goal'
import { calcBmi } from '../../lib/calc/safety'
import type { ProfileInput } from '../../lib/profileForm'

interface Props {
  input: ProfileInput
  now: Date
  /** 「今」の体重の見出し（設定画面では「今（7日平均）」） */
  currentLabel?: string
}

const kcal = (value: number) => Math.round(value).toLocaleString('ja-JP')

/** 入力内容から計算した目安を表示する */
export function PlanResult({ input, now, currentLabel = '今' }: Props) {
  const plan = calcEnergyPlan({
    sex: input.sex,
    weightKg: input.currentWeightKg,
    heightCm: input.heightCm,
    age: ageAt(input.birthYear, input.birthMonth, now),
    goalWeightKg: input.goalWeightKg,
    activityLevel: input.activityLevel,
    weeklyPacePercent: input.weeklyPacePercent,
  })
  const goalDate = estimateGoalDate(
    now,
    input.currentWeightKg,
    input.goalWeightKg,
    plan.effectiveWeeklyLossKg,
  )
  const remainingKg = input.currentWeightKg - input.goalWeightKg

  return (
    <div className="plan">
      <div className="plan__target">
        <p className="plan__target-label">1日の目安</p>
        <p className="plan__target-value">
          <span className="number">{kcal(plan.targetKcal)}</span>
          <span className="plan__target-unit">kcal</span>
        </p>
        {remainingKg <= 0 && (
          <p className="plan__note">
            目標体重に届いているため、減らす量は 0 にしています（体重を保つ目安です）。
          </p>
        )}
        {plan.adjustedToBmr && (
          <p className="plan__note">
            選んだペースだと基礎代謝を下回るため、基礎代謝と同じ値にしています。
          </p>
        )}
      </div>

      <dl className="stat-list">
        <div className="stat-list__row">
          <dt>基礎代謝</dt>
          <dd>
            <span className="number">{kcal(plan.bmr)}</span> kcal
          </dd>
        </div>
        <div className="stat-list__row">
          <dt>1日の消費（推定）</dt>
          <dd>
            <span className="number">{kcal(plan.tdee)}</span> kcal
          </dd>
        </div>
        <div className="stat-list__row">
          <dt>減らす量</dt>
          <dd>
            <span className="number">{kcal(plan.dailyDeficitKcal)}</span> kcal
          </dd>
        </div>
      </dl>

      <dl className="stat-list">
        <div className="stat-list__row">
          <dt>{currentLabel}</dt>
          <dd>
            <span className="number">{input.currentWeightKg.toFixed(1)}</span> kg
            <span className="stat-list__sub">
              BMI <span className="number">{calcBmi(input.currentWeightKg, input.heightCm).toFixed(1)}</span>
            </span>
          </dd>
        </div>
        <div className="stat-list__row">
          <dt>目標</dt>
          <dd>
            <span className="number">{input.goalWeightKg.toFixed(1)}</span> kg
            <span className="stat-list__sub">
              BMI <span className="number">{calcBmi(input.goalWeightKg, input.heightCm).toFixed(1)}</span>
            </span>
          </dd>
        </div>
        <div className="stat-list__row">
          <dt>目標まで</dt>
          <dd>
            {remainingKg > 0 ? (
              <>
                あと <span className="number">{remainingKg.toFixed(1)}</span> kg
              </>
            ) : (
              '届いています'
            )}
          </dd>
        </div>
      </dl>

      {goalDate && (
        <p className="plan__goal-date">
          このペースだと、<strong>{formatYearMonth(goalDate)}ごろ</strong>に目標に届く見込みです。
        </p>
      )}

      <p className="plan__disclaimer">
        一般的な計算式による目安で、医療アドバイスではありません。目安は体重の変化に合わせて自動で見直します。
      </p>
    </div>
  )
}
