import { useEffect, useRef, useState, type FormEvent } from 'react'
import { parseMealInput, type MealFormErrors, type MealFormValues } from '../../lib/meal'
import { deleteMeal, updateMeal } from '../../lib/mealRepo'
import type { MealEntry, MealType } from '../../lib/types'
import { MealFields, MealTypeField } from './MealFields'

interface Props {
  meal: MealEntry
  onClose: () => void
  onDone: (message: string) => void
}

/** 記録をタップしたときの編集画面（区分・品名・kcal を直す / 削除する） */
export function MealEditDialog({ meal, onClose, onDone }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [mealType, setMealType] = useState<MealType>(meal.mealType)
  const [values, setValues] = useState<MealFormValues>({ name: meal.name, kcal: String(meal.kcal) })
  const [errors, setErrors] = useState<MealFormErrors>({})
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  const handleSave = async (event: FormEvent) => {
    event.preventDefault()
    const result = parseMealInput(values)
    if (!result.ok) {
      setErrors(result.errors)
      return
    }
    try {
      await updateMeal(meal.id, { mealType, ...result.value })
      onDone(`「${result.value.name}」を直しました`)
    } catch (e) {
      console.error(e)
      setFailed(true)
    }
  }

  const handleDelete = async () => {
    if (!window.confirm(`「${meal.name}」（${meal.kcal}kcal）を削除しますか？`)) return
    try {
      await deleteMeal(meal.id)
      onDone(`「${meal.name}」を削除しました`)
    } catch (e) {
      console.error(e)
      setFailed(true)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="sheet"
      aria-labelledby="meal-edit-title"
      onClose={onClose}
      onCancel={onClose}
    >
      <form className="sheet__body" onSubmit={handleSave} noValidate>
        <h2 className="sheet__title" id="meal-edit-title">
          記録を直す
        </h2>
        <MealTypeField idPrefix="edit" mealType={mealType} onMealTypeChange={setMealType} />
        <MealFields
          idPrefix="edit"
          values={values}
          errors={errors}
          onChange={(next) => {
            setValues(next)
            setErrors({})
          }}
        />
        {failed && (
          <p className="field__error" role="alert">
            保存できませんでした。もう一度お試しください。
          </p>
        )}
        <div className="button-stack sheet__buttons">
          <button type="submit" className="button button--primary">
            保存する
          </button>
          <button type="button" className="button button--secondary" onClick={onClose}>
            閉じる
          </button>
          <button type="button" className="button button--text" onClick={handleDelete}>
            この記録を削除
          </button>
        </div>
      </form>
    </dialog>
  )
}
