import { findFavorite } from '../../lib/favorite'
import { formatKcal, groupByMealType, MEAL_TYPE_LABELS } from '../../lib/meal'
import type { Favorite, MealEntry } from '../../lib/types'

interface Props {
  meals: readonly MealEntry[]
  favorites: readonly Favorite[]
  onSelect: (meal: MealEntry) => void
  onToggleFavorite: (meal: MealEntry, favorite: Favorite | undefined) => void
}

/** その日の記録を、朝・昼・夕・間食ごとに表示する。☆でお気に入りに追加・解除できる */
export function MealList({ meals, favorites, onSelect, onToggleFavorite }: Props) {
  const groups = groupByMealType(meals)

  if (groups.length === 0) {
    return <p className="placeholder meal-list__empty">この日の記録はまだありません。</p>
  }

  return (
    <div className="meal-list">
      {groups.map((group) => (
        <section key={group.mealType} className="meal-group" aria-labelledby={`meal-group-${group.mealType}`}>
          <h3 className="meal-group__header" id={`meal-group-${group.mealType}`}>
            <span>{MEAL_TYPE_LABELS[group.mealType]}</span>
            <span className="meal-group__total">
              <span className="number">{formatKcal(group.totalKcal)}</span> kcal
            </span>
          </h3>
          <ul className="meal-group__list">
            {group.meals.map((meal) => {
              const favorite = findFavorite(favorites, meal.name, meal.kcal)
              return (
                <li key={meal.id} className="meal-item">
                  <button type="button" className="meal-row" onClick={() => onSelect(meal)}>
                    <span className="meal-row__name">{meal.name}</span>
                    <span className="meal-row__kcal">
                      <span className="number">{formatKcal(meal.kcal)}</span> kcal
                    </span>
                  </button>
                  <button
                    type="button"
                    className="meal-item__star"
                    aria-pressed={!!favorite}
                    aria-label={favorite ? `「${meal.name}」をお気に入りから外す` : `「${meal.name}」をお気に入りに追加`}
                    onClick={() => onToggleFavorite(meal, favorite)}
                  >
                    {favorite ? '★' : '☆'}
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
