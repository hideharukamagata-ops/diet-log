import { useState, type FormEvent } from 'react'
import { DateSwitcher } from '../../components/DateSwitcher'
import { Screen } from '../../components/Screen'
import { Toast } from '../../components/Toast'
import { useToast } from '../../components/useToast'
import { formatDateLabel, todayKey, type DateKey } from '../../lib/date'
import {
  addFavorite,
  deleteFavorite,
  listFavorites,
  recordFromFavorite,
  undoFavoriteUse,
} from '../../lib/favoriteRepo'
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
import type { Favorite, MealEntry, MealType } from '../../lib/types'
import { PhotoButton } from '../photo/PhotoButton'
import { PhotoEstimateScreen } from '../photo/PhotoEstimateScreen'
import { useLiveQuery } from '../../lib/useLiveQuery'
import { FavoritePicker } from './FavoritePicker'
import { MealEditDialog } from './MealEditDialog'
import { MealFields, MealTypeField } from './MealFields'
import { MealList } from './MealList'

const EMPTY: MealFormValues = { name: '', kcal: '' }

/**
 * 食事の記録: 区分は時刻から自動で選ぶ。
 * お気に入りはワンタップで、それ以外は品名と kcal を入れて記録する。
 */
interface Props {
  /** 設定の API キーの画面を開く（写真の解析にキーがないとき） */
  onOpenApiKeySettings: () => void
}

export function MealScreen({ onOpenApiKeySettings }: Props) {
  const today = todayKey()
  const [date, setDate] = useState<DateKey>(today)
  const [mealType, setMealType] = useState<MealType>(() => mealTypeForTime(new Date()))
  const [values, setValues] = useState<MealFormValues>(EMPTY)
  const [errors, setErrors] = useState<MealFormErrors>({})
  const [alsoFavorite, setAlsoFavorite] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const [editing, setEditing] = useState<MealEntry | null>(null)
  // 写真で記録しているときの写真（保存はせず、この画面を閉じると捨てる）
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const meals = useLiveQuery(() => listMealsByDate(date), [date])
  const favorites = useLiveQuery(listFavorites, [])
  const toast = useToast()

  const dayMeals = meals.status === 'ready' ? meals.value : []
  const favoriteList = favorites.status === 'ready' ? favorites.value : []
  const total = sumKcal(dayMeals)
  const label = MEAL_TYPE_LABELS[mealType]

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
      const favoriteResult = alsoFavorite
        ? await addFavorite(result.value.name, result.value.kcal)
        : null
      setValues(EMPTY)
      setErrors({})
      setAlsoFavorite(false)
      setSaveFailed(false)
      // 記録したらキーボードを閉じる
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      const note =
        favoriteResult === 'added'
          ? '（お気に入りにも追加）'
          : favoriteResult === 'exists'
            ? '（お気に入りには登録済み）'
            : ''
      toast.show(`${label}に「${result.value.name}」を記録しました${note}`)
    } catch (e) {
      console.error(e)
      setSaveFailed(true)
    }
  }

  const handlePickFavorite = async (favorite: Favorite) => {
    try {
      const use = await recordFromFavorite(favorite, date, mealType)
      toast.show(`${label}に「${favorite.name}」を記録しました`, {
        label: '取り消す',
        onClick: async () => {
          await undoFavoriteUse(use)
          toast.show(`「${favorite.name}」の記録を取り消しました`)
        },
      })
    } catch (e) {
      console.error(e)
      toast.show('記録できませんでした。もう一度お試しください')
    }
  }

  const handleToggleFavorite = async (meal: MealEntry, favorite: Favorite | undefined) => {
    try {
      if (favorite) {
        await deleteFavorite(favorite.id)
        toast.show(`「${meal.name}」をお気に入りから外しました`)
      } else {
        await addFavorite(meal.name, meal.kcal)
        toast.show(`「${meal.name}」をお気に入りに追加しました`)
      }
    } catch (e) {
      console.error(e)
      toast.show('変更できませんでした。もう一度お試しください')
    }
  }

  /** 手入力の欄に移る（写真の解析が使えないときなど） */
  const goManual = () => {
    setPhotoFile(null)
    requestAnimationFrame(() => {
      const input = document.getElementById('meal-name')
      input?.scrollIntoView({ block: 'center' })
      input?.focus()
    })
  }

  if (photoFile) {
    return (
      <>
        <PhotoEstimateScreen
          file={photoFile}
          date={date}
          today={today}
          initialMealType={mealType}
          onClose={() => {
            setPhotoFile(null)
            window.scrollTo(0, 0)
          }}
          onSaved={(message) => {
            setPhotoFile(null)
            window.scrollTo(0, 0)
            toast.show(message)
          }}
          onManual={goManual}
          onOpenSettings={onOpenApiKeySettings}
        />
        <Toast toast={toast.toast} onHide={toast.hide} />
      </>
    )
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

      <PhotoButton
        onPhoto={(file) => {
          setPhotoFile(file)
          window.scrollTo(0, 0)
        }}
        onOpenSettings={onOpenApiKeySettings}
        onManual={goManual}
      />

      <MealTypeField idPrefix="meal" mealType={mealType} onMealTypeChange={setMealType} />

      <FavoritePicker favorites={favoriteList} mealType={mealType} onPick={handlePickFavorite} />

      <form className="card meal-form" onSubmit={handleSubmit} noValidate aria-labelledby="meal-form-title">
        <h2 className="card__title" id="meal-form-title">
          入力して記録
        </h2>
        <MealFields idPrefix="meal" values={values} errors={errors} onChange={handleChange} />
        <label className="checkbox">
          <input
            type="checkbox"
            className="checkbox__input"
            checked={alsoFavorite}
            onChange={(e) => setAlsoFavorite(e.target.checked)}
          />
          <span className="checkbox__label">お気に入りにも追加</span>
        </label>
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
      <MealList
        meals={dayMeals}
        favorites={favoriteList}
        onSelect={setEditing}
        onToggleFavorite={handleToggleFavorite}
      />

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

      <Toast toast={toast.toast} onHide={toast.hide} />
    </Screen>
  )
}
