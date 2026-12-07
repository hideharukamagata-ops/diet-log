import { useEffect, useRef, useState, type FormEvent } from 'react'
import { deleteFavorite, updateFavorite } from '../../lib/favoriteRepo'
import { parseMealInput, type MealFormErrors, type MealFormValues } from '../../lib/meal'
import type { Favorite } from '../../lib/types'
import { MealFields } from '../meal/MealFields'

interface Props {
  favorite: Favorite
  onClose: () => void
  onDone: (message: string) => void
}

/** お気に入りの品名・kcal を直す / お気に入りから外す */
export function FavoriteEditDialog({ favorite, onClose, onDone }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [values, setValues] = useState<MealFormValues>({
    name: favorite.name,
    kcal: String(favorite.kcal),
  })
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
      await updateFavorite(favorite.id, result.value)
      onDone(`「${result.value.name}」を直しました`)
    } catch (e) {
      console.error(e)
      setFailed(true)
    }
  }

  const handleDelete = async () => {
    if (!window.confirm(`「${favorite.name}」をお気に入りから外しますか？（これまでの食事の記録は残ります）`))
      return
    try {
      await deleteFavorite(favorite.id)
      onDone(`「${favorite.name}」をお気に入りから外しました`)
    } catch (e) {
      console.error(e)
      setFailed(true)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="sheet"
      aria-labelledby="favorite-edit-title"
      onClose={onClose}
      onCancel={onClose}
    >
      <form className="sheet__body" onSubmit={handleSave} noValidate>
        <h2 className="sheet__title" id="favorite-edit-title">
          お気に入りを直す
        </h2>
        <MealFields
          idPrefix="favorite"
          values={values}
          errors={errors}
          onChange={(next) => {
            setValues(next)
            setErrors({})
          }}
        />
        <p className="sheet__note">直しても、これまでの食事の記録は変わりません。</p>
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
            お気に入りから外す
          </button>
        </div>
      </form>
    </dialog>
  )
}
