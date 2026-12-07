import { useEffect, useRef, useState } from 'react'
import { Screen } from '../../components/Screen'
import { addDays, formatDateLabel, formatMonthDay, todayKey, type DateKey } from '../../lib/date'
import { useLiveQuery } from '../../lib/useLiveQuery'
import {
  initialWeightFor,
  parseWeightInput,
  stepWeight,
  WEIGHT_STEP_KG,
} from '../../lib/weight'
import { deleteWeight, listWeights, saveWeight } from '../../lib/weightRepo'
import { WeightHistory } from './WeightHistory'

/** 体重の記録: 前回の値が入った状態で開き、「記録する」1回で保存できる */
export function WeightScreen() {
  const today = todayKey()
  const [date, setDate] = useState<DateKey>(today)
  const [input, setInput] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const weights = useLiveQuery(listWeights, [])
  const messageTimer = useRef<number | undefined>(undefined)

  const entries = weights.status === 'ready' ? weights.value : []
  const recordOfDay = entries.find((e) => e.date === date)

  // 日付を切り替えたら（または記録を読み込んだら）、その日の値か前回の値を入れ直す
  // （React の推奨どおり、effect ではなく描画中に変化を検知して state を更新する）
  const initial = weights.status === 'ready' ? initialWeightFor(date, entries) : null
  const syncKey = `${date}|${initial ?? ''}`
  const [syncedKey, setSyncedKey] = useState<string | null>(null)
  if (syncKey !== syncedKey) {
    setSyncedKey(syncKey)
    setInput(initial === null ? '' : initial.toFixed(1))
    setError(null)
  }

  useEffect(() => () => window.clearTimeout(messageTimer.current), [])

  const showMessage = (text: string) => {
    setMessage(text)
    window.clearTimeout(messageTimer.current)
    messageTimer.current = window.setTimeout(() => setMessage(null), 2500)
  }

  const handleStep = (delta: number) => {
    const parsed = parseWeightInput(input)
    const base = parsed.ok ? parsed.value : (initial ?? 60)
    setInput(stepWeight(base, delta).toFixed(1))
    setError(null)
  }

  const handleSave = async () => {
    const parsed = parseWeightInput(input)
    if (!parsed.ok) {
      setError(parsed.error)
      return
    }
    try {
      await saveWeight(date, parsed.value)
      setInput(parsed.value.toFixed(1))
      // 保存したらキーボードを閉じる
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      showMessage(`${formatDateLabel(date, today)}の体重を記録しました`)
    } catch (e) {
      console.error(e)
      setError('保存できませんでした。もう一度「記録する」を押してください。')
    }
  }

  const handleDelete = async () => {
    if (!recordOfDay) return
    const label = formatMonthDay(date, today)
    if (!window.confirm(`${label}の記録（${recordOfDay.weightKg.toFixed(1)}kg）を削除しますか？`))
      return
    try {
      await deleteWeight(date)
      showMessage(`${label}の記録を削除しました`)
    } catch (e) {
      console.error(e)
      setError('削除できませんでした。もう一度お試しください。')
    }
  }

  const selectDate = (next: DateKey) => {
    setDate(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <Screen title="体重">
      <div className="weight-entry">
        <div className="date-switcher">
          <button
            type="button"
            className="date-switcher__button"
            onClick={() => setDate(addDays(date, -1))}
            aria-label="前の日"
          >
            ‹
          </button>
          <p className="date-switcher__label" aria-live="polite">
            {formatDateLabel(date, today)}
            {date !== today && (
              <button type="button" className="date-switcher__today" onClick={() => setDate(today)}>
                今日に戻る
              </button>
            )}
          </p>
          <button
            type="button"
            className="date-switcher__button"
            onClick={() => setDate(addDays(date, 1))}
            disabled={date >= today}
            aria-label="次の日"
          >
            ›
          </button>
        </div>

        <div className="weight-input">
          <button
            type="button"
            className="weight-input__step"
            onClick={() => handleStep(-WEIGHT_STEP_KG)}
            aria-label="0.1kg 減らす"
          >
            −
          </button>
          <label className="weight-input__box" data-invalid={!!error || undefined}>
            <span className="visually-hidden">体重</span>
            <input
              id="weightKg"
              className="weight-input__field number"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="00.0"
              value={input}
              onChange={(e) => {
                setInput(e.target.value)
                setError(null)
              }}
              aria-invalid={!!error || undefined}
              aria-describedby={error ? 'weightKg-error' : undefined}
            />
            <span className="weight-input__unit">kg</span>
          </label>
          <button
            type="button"
            className="weight-input__step"
            onClick={() => handleStep(WEIGHT_STEP_KG)}
            aria-label="0.1kg 増やす"
          >
            ＋
          </button>
        </div>

        {error && (
          <p className="field__error weight-entry__error" id="weightKg-error" role="alert">
            {error}
          </p>
        )}

        <div className="button-stack">
          <button
            type="button"
            className="button button--primary"
            onClick={handleSave}
            disabled={weights.status !== 'ready'}
          >
            {recordOfDay ? '上書きする' : '記録する'}
          </button>
          {recordOfDay && (
            <button type="button" className="button button--text" onClick={handleDelete}>
              この日の記録を削除
            </button>
          )}
        </div>

        <p className="toast" role="status" data-visible={!!message || undefined}>
          {message}
        </p>
      </div>

      <WeightHistory entries={entries} today={today} selected={date} onSelect={selectDate} />
    </Screen>
  )
}
