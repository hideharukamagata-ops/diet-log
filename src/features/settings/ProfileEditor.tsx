import { useState } from 'react'
import { focusFirstError } from '../onboarding/focusFirstError'
import { PlanResult } from '../onboarding/PlanResult'
import { ProfileForm } from '../onboarding/ProfileForm'
import { summarizeWeight, type WeightBasis } from '../../lib/dashboard'
import { todayKey } from '../../lib/date'
import {
  profileToFormValues,
  validateProfileForm,
  type ProfileFormErrors,
  type ProfileFormValues,
  type ProfileInput,
} from '../../lib/profileForm'
import { getProfile, updateProfile } from '../../lib/profileRepo'
import type { Profile } from '../../lib/types'
import { useLiveQuery } from '../../lib/useLiveQuery'
import { listWeights } from '../../lib/weightRepo'

interface Props {
  onBack: () => void
  onSaved: () => void
}

/** 設定 > 目標・プロフィール（初回設定と同じフォームで直す → 目安を確認 → 保存） */
export function ProfileEditor({ onBack, onSaved }: Props) {
  // 開いたときの内容で入力欄を作る（保存後に読み直されても、入力中の値は変えない）
  const [loaded] = useState(() => ({ today: todayKey() }))
  const data = useLiveQuery(
    async () => ({ profile: await getProfile(), weights: await listWeights() }),
    [],
  )

  if (data.status !== 'ready' || data.value.profile === null) {
    return (
      <section className="screen">
        <BackButton onClick={onBack} />
        <h1 className="screen__title">目標・プロフィール</h1>
      </section>
    )
  }

  const { profile, weights } = data.value
  const basis = summarizeWeight(weights, profile.goalWeightKg, loaded.today).basis
  return <EditorBody profile={profile} basis={basis} onBack={onBack} onSaved={onSaved} />
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="back-button" onClick={onClick}>
      ‹ 設定
    </button>
  )
}

interface BodyProps extends Props {
  profile: Profile
  basis: WeightBasis | null
}

function EditorBody({ profile, basis, onBack, onSaved }: BodyProps) {
  const [values, setValues] = useState<ProfileFormValues>(() =>
    profileToFormValues(profile, basis?.kg ?? null),
  )
  const [errors, setErrors] = useState<ProfileFormErrors>({})
  const [confirmed, setConfirmed] = useState<{ input: ProfileInput; now: Date } | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(false)

  // 体重の記録があるときは、今の体重は 7日平均（または最新の記録）を表示するだけにする
  const currentWeight = basis
    ? {
        label: basis.kind === 'trend' ? '今の体重（7日平均）' : '今の体重（最新の記録）',
        hint: '体重は「体重」タブで記録します。ここでは目安の計算に使います。',
      }
    : undefined

  const handleChange = (next: ProfileFormValues) => {
    setValues(next)
    // 直した欄のメッセージは消す
    if (Object.keys(errors).length > 0) {
      const cleared = { ...errors }
      for (const key of Object.keys(next) as (keyof ProfileFormValues)[]) {
        if (next[key] !== values[key]) delete cleared[key]
      }
      setErrors(cleared)
    }
  }

  const handleSubmit = () => {
    const now = new Date()
    const result = validateProfileForm(values, now, { allowGoalAtOrAboveCurrent: true })
    if (!result.ok) {
      setErrors(result.errors)
      requestAnimationFrame(() => focusFirstError(result.errors))
      return
    }
    setErrors({})
    setConfirmed({ input: result.value, now })
    window.scrollTo(0, 0)
  }

  const handleSave = async () => {
    if (!confirmed) return
    setSaving(true)
    setSaveError(false)
    try {
      await updateProfile(confirmed.input, { saveTodayWeight: basis === null })
      onSaved()
    } catch (error) {
      console.error(error)
      setSaveError(true)
      setSaving(false)
    }
  }

  if (confirmed) {
    return (
      <section className="screen">
        <h1 className="screen__title">変更後の目安</h1>
        <PlanResult
          input={confirmed.input}
          now={confirmed.now}
          currentLabel={basis?.kind === 'trend' ? '今（7日平均）' : '今'}
        />
        {saveError && (
          <p className="field__error" role="alert">
            保存できませんでした。もう一度「この内容で保存」を押してください。
          </p>
        )}
        <div className="button-stack">
          <button
            type="button"
            className="button button--primary"
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? '保存しています…' : 'この内容で保存'}
          </button>
          <button
            type="button"
            className="button button--secondary"
            onClick={() => {
              setConfirmed(null)
              setSaveError(false)
              window.scrollTo(0, 0)
            }}
            disabled={saving}
          >
            入力に戻る
          </button>
        </div>
      </section>
    )
  }

  return (
    <section className="screen">
      <BackButton onClick={onBack} />
      <h1 className="screen__title">目標・プロフィール</h1>
      <p className="screen__lead">
        直したい項目を変えて「目安を計算する」を押してください。保存する前に、変更後の目安を確認できます。
      </p>
      <ProfileForm
        values={values}
        errors={errors}
        onChange={handleChange}
        onSubmit={handleSubmit}
        submitLabel="目安を計算する"
        currentWeight={currentWeight}
      />
    </section>
  )
}
