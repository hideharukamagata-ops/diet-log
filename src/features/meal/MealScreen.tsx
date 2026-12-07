import { useState, type FormEvent } from 'react'
import { DateSwitcher } from '../../components/DateSwitcher'
import { Screen } from '../../components/Screen'
import { Toast } from '../../components/Toast'
import { useToast } from '../../components/useToast'
import { formatDateLabel, todayKey, type DateKey } from '../../lib/date'
import {
  formatKcal,
  MEAL_TYPE_LABELS,
  mealTypeForTime,
  parseMealInput,
  sumKcal,
  type MealFormErrors,
  type MealFormValues,
} from '../../lib/meal'
import { addMeal, listMealsByDate } from '../../lib/mealRepo'
import type { MealEntry, MealType } from '../../lib/types'
import { useLiveQuery } from '../../lib/useLiveQuery'
import { MealEditDialog } from './MealEditDialog'
import { MealFields } from './MealFields'
import { MealList } from './MealList'

const EMPTY: MealFormValues = { name: '', kcal: '' }

/** 食事の記録（手入力）: 区分は時刻から自動で選び、品名と kcal を入れて記録する */
export function MealScreen() {
  const today = todayKey()
  const [date, setDate] = useState<DateKey>(today)
  const [mealType, setMealType] = useState<MealType>(() => mealTypeForTime(new Date()))
  const [values, setValues] = useState<MealFormValues>(EMPTY)
  const [errors, setErrors] = useState<MealFormErrors>({})
  const [saveFailed, setSaveFailed] = useState(false)
  const [editing, setEditing] = useState<MealEntry | null>(null)
  const meals = useLiveQuery(() => listMealsByDate(date), [date])
  const toast = useToast()

  const dayMeals = meals.status === 'ready' ? meals.value : []
  const total = sumKcal(dayMeals)

  const handleChange = (next: MealFormValues) => {
    // 直した欄のメッセージは消す
    setErrors((prev) => ({
      name: next.name !== values.name ? undefined : prev.name,
      kcal: next.kcal !== values.kcal ? undefined : prev.kcal,
    }))
    setValues(next)
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const result = parseMealInput(values)
    if (!result.ok) {
      setErrors(result.errors)
      return
    }
    try {
      await addMeal({ date, mealType, ...result.value, source: 'manual' })
      setValues(EMPTY)
      setErrors({})
      setSaveFailed(false)
      // 記録したらキーボードを閉じる
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      toast.show(`${MEAL_TYPE_LABELS[mealType]}に「${result.value.name}」を記録しました`)
    } catch (e) {
      console.error(e)
      setSaveFailed(true)
    }
  }

  return (
    <Screen title="食事">
      <DateSwitcher date={date} today={today} onChange={setDate} />

      <p className="day-total">
        <span className="day-total__label">{formatDateLabel(date, today)}の合計</span>
        <span className="day-total__value">
          <span className="number">{formatKcal(total)}</span>
          <span className="day-total__unit">kcal</span>
        </span>
      </p>

      <form className="card meal-form" onSubmit={handleSubmit} noValidate>
        <MealFields
          idPrefix="meal"
          mealType={mealType}
          onMealTypeChange={setMealType}
          values={values}
          errors={errors}
          onChange={handleChange}
        />
        {saveFailed && (
          <p className="field__error" role="alert">
            記録できませんでした。もう一度「記録する」を押してください。
          </p>
        )}
        <button type="submit" className="button button--primary meal-form__submit">
          記録する
        </button>
      </form>

      <h2 className="section-title">{formatDateLabel(date, today)}の記録</h2>
      <MealList meals={dayMeals} onSelect={setEditing} />

      {editing && (
        <MealEditDialog
          key={editing.id}
          meal={editing}
          onClose={() => setEditing(null)}
          onDone={(message) => {
            setEditing(null)
            toast.show(message)
          }}
        />
      )}

      <Toast message={toast.message} />
    </Screen>
  )
}
