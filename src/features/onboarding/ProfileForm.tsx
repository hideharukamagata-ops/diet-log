import type { FormEvent } from 'react'
import { ChoiceGroup, type Choice } from '../../components/ChoiceGroup'
import { describedBy } from '../../components/describedBy'
import { Field } from '../../components/Field'
import { MIN_BMI, minGoalWeightKg, PACE_OPTIONS } from '../../lib/calc/safety'
import { parseDecimal } from '../../lib/number'
import {
  PROFILE_LIMITS,
  type ProfileFormErrors,
  type ProfileFormValues,
} from '../../lib/profileForm'
import type { ActivityLevel, Sex, WeeklyPacePercent } from '../../lib/types'

const SEX_CHOICES: Choice<Sex>[] = [
  { value: 'female', label: '女性' },
  { value: 'male', label: '男性' },
]

const ACTIVITY_CHOICES: Choice<ActivityLevel>[] = [
  { value: 'low', label: '低い', description: '座って過ごすことが多い' },
  { value: 'normal', label: 'ふつう', description: '座り仕事が中心だが、通勤や家事で歩く' },
  { value: 'high', label: '高い', description: '立ち仕事が多い、または運動の習慣がある' },
]

const PACE_LABELS: Record<WeeklyPacePercent, string> = {
  0.25: 'ゆっくり（週に体重の0.25%）',
  0.5: 'ふつう（週に体重の0.5%）',
  0.75: 'やや早め（週に体重の0.75%）',
  1: '早め（週に体重の1%・上限）',
}

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1)

interface Props {
  values: ProfileFormValues
  errors: ProfileFormErrors
  onChange: (values: ProfileFormValues) => void
  onSubmit: () => void
  submitLabel: string
  /**
   * 「今の体重」を書き換えられないようにする（設定画面での変更用）。
   * 体重の記録は体重タブで行い、ここでは7日平均を表示するだけにする。
   */
  currentWeight?: { label: string; hint: string }
}

/** プロフィールと目標の入力フォーム（初回設定と、設定画面の目標変更で使う） */
export function ProfileForm({
  values,
  errors,
  onChange,
  onSubmit,
  submitLabel,
  currentWeight,
}: Props) {
  const set = <K extends keyof ProfileFormValues>(key: K, value: ProfileFormValues[K]) =>
    onChange({ ...values, [key]: value })

  // 身長が入っていれば、BMI 18.5 になる体重を先に案内する
  const height = parseDecimal(values.heightCm)
  const heightOk =
    height !== null &&
    height >= PROFILE_LIMITS.heightCm.min &&
    height <= PROFILE_LIMITS.heightCm.max
  const goalHint = heightOk
    ? `身長 ${height}cm なら ${minGoalWeightKg(height).toFixed(1)}kg 以上で設定できます（BMI ${MIN_BMI}）`
    : undefined

  // 今の体重が入っていれば、ペースごとの1週間の減量を表示する
  const weight = parseDecimal(values.currentWeightKg)
  const paceChoices: Choice<WeeklyPacePercent>[] = PACE_OPTIONS.map((pace) => ({
    value: pace,
    label: PACE_LABELS[pace],
    description:
      weight !== null && weight > 0
        ? `1週間に約 ${((weight * pace) / 100).toFixed(2)}kg`
        : undefined,
  }))

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    onSubmit()
  }

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      <Field id="heightCm" label="身長" error={errors.heightCm}>
        <div className="input-box" data-invalid={!!errors.heightCm || undefined}>
          <input
            id="heightCm"
            className="input-box__input number"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            placeholder="例: 165"
            value={values.heightCm}
            onChange={(e) => set('heightCm', e.target.value)}
            aria-invalid={!!errors.heightCm || undefined}
            aria-describedby={describedBy('heightCm', false, errors.heightCm)}
          />
          <span className="input-box__unit">cm</span>
        </div>
      </Field>

      <Field id="sex" label="性別" error={errors.sex} group>
        <ChoiceGroup
          id="sex"
          name="sex"
          layout="row"
          choices={SEX_CHOICES}
          value={values.sex}
          onChange={(v) => set('sex', v)}
          invalid={!!errors.sex}
          describedBy={describedBy('sex', false, errors.sex)}
        />
      </Field>

      <div className="field-row">
        <Field id="birthYear" label="生まれた年" error={errors.birthYear}>
          <div className="input-box" data-invalid={!!errors.birthYear || undefined}>
            <input
              id="birthYear"
              className="input-box__input number"
              type="text"
              inputMode="numeric"
              autoComplete="bday-year"
              maxLength={4}
              placeholder="例: 1985"
              value={values.birthYear}
              onChange={(e) => set('birthYear', e.target.value)}
              aria-invalid={!!errors.birthYear || undefined}
              aria-describedby={describedBy('birthYear', false, errors.birthYear)}
            />
            <span className="input-box__unit">年</span>
          </div>
        </Field>
        <Field id="birthMonth" label="月" error={errors.birthMonth}>
          <div
            className="input-box input-box--select"
            data-invalid={!!errors.birthMonth || undefined}
          >
            <select
              id="birthMonth"
              className="input-box__input number"
              autoComplete="bday-month"
              data-empty={values.birthMonth === '' || undefined}
              value={values.birthMonth}
              onChange={(e) => set('birthMonth', e.target.value)}
              aria-invalid={!!errors.birthMonth || undefined}
              aria-describedby={describedBy('birthMonth', false, errors.birthMonth)}
            >
              <option value="">選ぶ</option>
              {MONTHS.map((m) => (
                <option key={m} value={String(m)}>
                  {m}
                </option>
              ))}
            </select>
            <span className="input-box__unit">月</span>
          </div>
        </Field>
      </div>

      <Field
        id="currentWeightKg"
        label={currentWeight?.label ?? '今の体重'}
        hint={currentWeight?.hint}
        error={errors.currentWeightKg}
      >
        <div
          className="input-box"
          data-invalid={!!errors.currentWeightKg || undefined}
          data-readonly={currentWeight ? true : undefined}
        >
          <input
            id="currentWeightKg"
            className="input-box__input number"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            placeholder="例: 68.5"
            readOnly={!!currentWeight}
            value={values.currentWeightKg}
            onChange={(e) => set('currentWeightKg', e.target.value)}
            aria-invalid={!!errors.currentWeightKg || undefined}
            aria-describedby={describedBy(
              'currentWeightKg',
              !!currentWeight,
              errors.currentWeightKg,
            )}
          />
          <span className="input-box__unit">kg</span>
        </div>
      </Field>

      <Field id="goalWeightKg" label="目標体重" hint={goalHint} error={errors.goalWeightKg}>
        <div className="input-box" data-invalid={!!errors.goalWeightKg || undefined}>
          <input
            id="goalWeightKg"
            className="input-box__input number"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            placeholder="例: 62"
            value={values.goalWeightKg}
            onChange={(e) => set('goalWeightKg', e.target.value)}
            aria-invalid={!!errors.goalWeightKg || undefined}
            aria-describedby={describedBy('goalWeightKg', !!goalHint, errors.goalWeightKg)}
          />
          <span className="input-box__unit">kg</span>
        </div>
      </Field>

      <Field id="activityLevel" label="ふだんの活動量" error={errors.activityLevel} group>
        <ChoiceGroup
          id="activityLevel"
          name="activityLevel"
          choices={ACTIVITY_CHOICES}
          value={values.activityLevel}
          onChange={(v) => set('activityLevel', v)}
          invalid={!!errors.activityLevel}
          describedBy={describedBy('activityLevel', false, errors.activityLevel)}
        />
      </Field>

      <Field id="weeklyPacePercent" label="減量のペース" error={errors.weeklyPacePercent} group>
        <ChoiceGroup
          id="weeklyPacePercent"
          name="weeklyPacePercent"
          choices={paceChoices}
          value={values.weeklyPacePercent}
          onChange={(v) => set('weeklyPacePercent', v)}
          invalid={!!errors.weeklyPacePercent}
          describedBy={describedBy('weeklyPacePercent', false, errors.weeklyPacePercent)}
        />
      </Field>

      <div className="button-stack">
        <button type="submit" className="button button--primary">
          {submitLabel}
        </button>
      </div>
    </form>
  )
}

