import { useState } from 'react'
import { AddToHomeCard } from '../../components/AddToHomeCard'
import {
  EMPTY_PROFILE_FORM,
  validateProfileForm,
  type ProfileFormErrors,
  type ProfileFormValues,
  type ProfileInput,
} from '../../lib/profileForm'
import { saveInitialProfile } from '../../lib/profileRepo'
import { BackupImport } from '../settings/BackupImport'
import { focusFirstError } from './focusFirstError'
import { PlanResult } from './PlanResult'
import { ProfileForm } from './ProfileForm'

/** 初回設定: 入力 → 結果の確認 → 保存（保存するとホームに切り替わる） */
export function OnboardingScreen() {
  const [values, setValues] = useState<ProfileFormValues>(EMPTY_PROFILE_FORM)
  const [errors, setErrors] = useState<ProfileFormErrors>({})
  const [confirmed, setConfirmed] = useState<{ input: ProfileInput; now: Date } | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(false)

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
    const result = validateProfileForm(values, now)
    if (!result.ok) {
      setErrors(result.errors)
      // メッセージが表示されてから移動する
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
      await saveInitialProfile(confirmed.input)
      // 保存すると App がプロフィールを読み直し、ホームに切り替わる
    } catch (error) {
      console.error(error)
      setSaveError(true)
      setSaving(false)
    }
  }

  const handleBack = () => {
    setConfirmed(null)
    setSaveError(false)
    window.scrollTo(0, 0)
  }

  if (confirmed) {
    return (
      <section className="screen">
        <h1 className="screen__title">あなたの目安</h1>
        <PlanResult input={confirmed.input} now={confirmed.now} />
        {saveError && (
          <p className="field__error" role="alert">
            保存できませんでした。もう一度「この内容ではじめる」を押してください。
          </p>
        )}
        <div className="button-stack">
          <button
            type="button"
            className="button button--primary"
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? '保存しています…' : 'この内容ではじめる'}
          </button>
          <button
            type="button"
            className="button button--secondary"
            onClick={handleBack}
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
      <h1 className="screen__title">はじめの設定</h1>
      <AddToHomeCard hasData={false} />
      <p className="screen__lead">
        1日の目安カロリーを計算するために、いくつか教えてください。入力した内容は、この端末の中だけに保存されます。
      </p>
      <div className="onboarding-restore">
        <p className="onboarding-restore__text">
          機種変更などで、前に書き出したデータがあるときは、入力しなくても読み込んで始められます。
        </p>
        {/* 読み込むとプロフィールが入り、App がホームに切り替える */}
        <BackupImport
          currentCounts={null}
          buttonLabel="書き出したデータを読み込む"
          buttonClassName="button button--text onboarding-restore__button"
          onDone={() => {}}
        />
      </div>
      <ProfileForm
        values={values}
        errors={errors}
        onChange={handleChange}
        onSubmit={handleSubmit}
        submitLabel="目安を計算する"
      />
    </section>
  )
}
