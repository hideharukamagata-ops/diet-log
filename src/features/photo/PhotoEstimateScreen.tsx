import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { getApiKey } from '../../lib/apiKeyRepo'
import { formatDateLabel, type DateKey } from '../../lib/date'
import { estimateMealFromPhoto, type EstimateError } from '../../lib/gemini/client'
import { preparePhoto, type PreparedPhoto } from '../../lib/image'
import { formatKcal, MEAL_TYPE_LABELS } from '../../lib/meal'
import { addMeals } from '../../lib/mealRepo'
import {
  checkItemsForSave,
  estimateErrorView,
  sumEditableKcal,
  toEditableItems,
  type EditableItem,
  type ItemErrors,
} from '../../lib/photoEstimate'
import type { MealType } from '../../lib/types'
import { MealTypeField } from '../meal/MealFields'
import { PhotoItemEditor } from './PhotoItemEditor'

type Phase =
  | { kind: 'preparing' }
  | { kind: 'analyzing' }
  | { kind: 'result'; items: EditableItem[] }
  | { kind: 'no_food' }
  | { kind: 'no_key' }
  | { kind: 'photo_error' }
  | { kind: 'error'; error: Exclude<EstimateError, 'cancelled'> }

interface Props {
  file: File
  date: DateKey
  today: DateKey
  initialMealType: MealType
  onClose: () => void
  onSaved: (message: string) => void
  onManual: () => void
  onOpenSettings: () => void
}

/**
 * 写真で記録: 写真を縮小 → Gemini で推定 → 料理ごとに直して保存。
 * 写真はこの画面の中（メモリ）にだけ置き、画面を閉じると捨てる。
 */
export function PhotoEstimateScreen({
  file,
  date,
  today,
  initialMealType,
  onClose,
  onSaved,
  onManual,
  onOpenSettings,
}: Props) {
  const [phase, setPhase] = useState<Phase>({ kind: 'preparing' })
  const [photo, setPhoto] = useState<PreparedPhoto | null>(null)
  const [mealType, setMealType] = useState<MealType>(initialMealType)
  const [errors, setErrors] = useState<Record<string, ItemErrors>>({})
  const [saving, setSaving] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const controllerRef = useRef<AbortController | null>(null)
  const reselectRef = useRef<HTMLInputElement>(null)

  const estimate = async (target: PreparedPhoto) => {
    controllerRef.current?.abort()
    const apiKey = await getApiKey()
    if (apiKey === null) {
      setPhase({ kind: 'no_key' })
      return
    }
    const controller = new AbortController()
    controllerRef.current = controller
    setPhase({ kind: 'analyzing' })
    const outcome = await estimateMealFromPhoto({ apiKey, imageBase64: target.base64, signal: controller.signal })
    if (controller.signal.aborted) return
    if (outcome.ok) {
      setErrors({})
      setPhase(
        outcome.estimate.status === 'no_food'
          ? { kind: 'no_food' }
          : { kind: 'result', items: toEditableItems(outcome.estimate.items) },
      )
    } else if (outcome.error !== 'cancelled') {
      if (outcome.detail) console.warn('写真の解析:', outcome.error, outcome.detail)
      setPhase({ kind: 'error', error: outcome.error })
    }
  }

  const analyze = async (target: File) => {
    setPhase({ kind: 'preparing' })
    setPhoto(null)
    let prepared: PreparedPhoto
    try {
      prepared = await preparePhoto(target)
    } catch (e) {
      console.error(e)
      setPhase({ kind: 'photo_error' })
      return
    }
    setPhoto(prepared)
    await estimate(prepared)
  }

  useEffect(() => {
    // 開発時の StrictMode では effect が2回動くので、すぐには始めず、片づけられたら取り消す（API を2回呼ばない）
    const timer = setTimeout(() => void analyze(file), 0)
    return () => {
      clearTimeout(timer)
      controllerRef.current?.abort()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 写真が変わったときだけ始める
  }, [file])

  const cancel = () => {
    controllerRef.current?.abort()
    onClose()
  }

  const reselect = (event: ChangeEvent<HTMLInputElement>) => {
    const next = event.target.files?.[0]
    event.target.value = ''
    if (next) void analyze(next)
  }

  const items = phase.kind === 'result' ? phase.items : []
  const total = sumEditableKcal(items)
  const label = MEAL_TYPE_LABELS[mealType]

  const updateItems = (next: EditableItem[]) => {
    setPhase({ kind: 'result', items: next })
  }

  const handleSave = async () => {
    const check = checkItemsForSave(items)
    if (!check.ok) {
      setErrors(check.errors)
      const firstKey = items.find((i) => check.errors[i.key])?.key
      const field = firstKey && (check.errors[firstKey].name ? 'name' : 'kcal')
      requestAnimationFrame(() => document.getElementById(`${firstKey}-${field}`)?.focus())
      return
    }
    setSaving(true)
    setSaveFailed(false)
    try {
      await addMeals(check.meals.map((m) => ({ ...m, date, mealType, source: 'photo' as const })))
      const sum = check.meals.reduce((s, m) => s + m.kcal, 0)
      onSaved(`${label}に${check.meals.length}品（${formatKcal(sum)} kcal）を記録しました`)
    } catch (e) {
      console.error(e)
      setSaveFailed(true)
      setSaving(false)
    }
  }

  const manualButton = (
    <button type="button" className="button button--secondary" onClick={onManual}>
      手入力で記録する
    </button>
  )
  const reselectButton = (
    <button type="button" className="button button--primary" onClick={() => reselectRef.current?.click()}>
      別の写真を選ぶ
    </button>
  )

  return (
    <section className="screen photo-screen">
      <button type="button" className="back-button" onClick={cancel}>
        ‹ 食事
      </button>
      <h1 className="screen__title">写真で記録</h1>
      <input
        ref={reselectRef}
        className="visually-hidden"
        type="file"
        accept="image/*"
        tabIndex={-1}
        aria-hidden="true"
        onChange={reselect}
      />

      {photo && <img className="photo-screen__preview" src={photo.dataUrl} alt="解析する写真" />}

      {(phase.kind === 'preparing' || phase.kind === 'analyzing') && (
        <div className="photo-loading" role="status" aria-live="polite">
          <span className="photo-loading__spinner" aria-hidden="true" />
          <p className="photo-loading__text">
            {phase.kind === 'preparing' ? '写真を準備しています…' : '写真を解析しています…'}
          </p>
          <p className="photo-loading__note">30秒ほどかかることがあります。</p>
          <button type="button" className="button button--secondary photo-loading__cancel" onClick={cancel}>
            キャンセル
          </button>
        </div>
      )}

      {phase.kind === 'no_key' && (
        <div className="photo-message" role="alert">
          <p className="photo-message__text">写真の解析には Gemini の API キーが必要です。設定で登録してください。</p>
          <div className="button-stack photo-message__buttons">
            <button type="button" className="button button--primary" onClick={onOpenSettings}>
              設定を開く
            </button>
            {manualButton}
          </div>
        </div>
      )}

      {phase.kind === 'photo_error' && (
        <div className="photo-message" role="alert">
          <p className="photo-message__text">写真を読み込めませんでした。別の写真でお試しください。</p>
          <div className="button-stack photo-message__buttons">
            {reselectButton}
            {manualButton}
          </div>
        </div>
      )}

      {phase.kind === 'no_food' && (
        <div className="photo-message" role="alert">
          <p className="photo-message__text">
            食べ物が見つかりませんでした。別の写真で試すか、手入力で記録してください。
          </p>
          <div className="button-stack photo-message__buttons">
            {reselectButton}
            {manualButton}
          </div>
        </div>
      )}

      {phase.kind === 'error' && (
        <ErrorMessage
          error={phase.error}
          onRetry={() => photo && void estimate(photo)}
          onOpenSettings={onOpenSettings}
          manualButton={manualButton}
        />
      )}

      {phase.kind === 'result' && (
        <>
          <p className="photo-result__date">
            {formatDateLabel(date, today)}の食事として記録します。
          </p>
          <MealTypeField idPrefix="photo" mealType={mealType} onMealTypeChange={setMealType} />

          <h2 className="section-title">推定した料理</h2>
          {items.length === 0 ? (
            <p className="photo-result__empty">料理がありません。別の写真を選ぶか、手入力で記録してください。</p>
          ) : (
            <ul className="photo-items">
              {items.map((item) => (
                <PhotoItemEditor
                  key={item.key}
                  item={item}
                  errors={errors[item.key]}
                  onChange={(next) => {
                    updateItems(items.map((i) => (i.key === next.key ? next : i)))
                    // 直した行のメッセージは消す
                    if (errors[next.key]) {
                      const rest = { ...errors }
                      delete rest[next.key]
                      setErrors(rest)
                    }
                  }}
                  onDelete={() => updateItems(items.filter((i) => i.key !== item.key))}
                />
              ))}
            </ul>
          )}

          <p className="photo-total">
            <span className="photo-total__label">合計</span>
            <span className="photo-total__value">
              約 <span className="number">{formatKcal(total)}</span> kcal
            </span>
          </p>
          <p className="photo-disclaimer">写真からの推定です。量や調理法によって変わります</p>

          {saveFailed && (
            <p className="field__error" role="alert">
              記録できませんでした。もう一度「保存する」を押してください。
            </p>
          )}
          <div className="button-stack">
            <button
              type="button"
              className="button button--primary"
              onClick={handleSave}
              disabled={saving || items.length === 0}
            >
              {saving ? '保存しています…' : '保存する'}
            </button>
            <button type="button" className="button button--secondary" onClick={cancel} disabled={saving}>
              やめる
            </button>
          </div>
        </>
      )}
    </section>
  )
}

function ErrorMessage({
  error,
  onRetry,
  onOpenSettings,
  manualButton,
}: {
  error: Exclude<EstimateError, 'cancelled'>
  onRetry: () => void
  onOpenSettings: () => void
  manualButton: ReactNode
}) {
  const view = estimateErrorView(error)
  return (
    <div className="photo-message" role="alert">
      <p className="photo-message__text">{view.message}</p>
      <div className="button-stack photo-message__buttons">
        {view.canRetry && (
          <button type="button" className="button button--primary" onClick={onRetry}>
            もう一度試す
          </button>
        )}
        {view.showSettings && (
          <button type="button" className="button button--primary" onClick={onOpenSettings}>
            設定を開く
          </button>
        )}
        {manualButton}
      </div>
    </div>
  )
}
