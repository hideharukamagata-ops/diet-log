import { useState } from 'react'
import { FAVORITES_SHOWN } from '../../lib/favorite'
import { formatKcal, MEAL_TYPE_LABELS } from '../../lib/meal'
import type { Favorite, MealType } from '../../lib/types'

interface Props {
  favorites: readonly Favorite[]
  mealType: MealType
  onPick: (favorite: Favorite) => void
}

/** お気に入りのボタン（よく使う順）。タップすると、選んでいる区分にすぐ記録する */
export function FavoritePicker({ favorites, mealType, onPick }: Props) {
  const [showAll, setShowAll] = useState(false)
  const shown = showAll ? favorites : favorites.slice(0, FAVORITES_SHOWN)

  return (
    <section className="favorites" aria-labelledby="favorites-title">
      <h2 className="section-title" id="favorites-title">
        お気に入り
        {favorites.length > 0 && (
          <span className="section-title__note">タップで{MEAL_TYPE_LABELS[mealType]}に記録</span>
        )}
      </h2>
      {favorites.length === 0 ? (
        <p className="favorites__empty">
          下の「お気に入りにも追加」にチェックして記録すると、ここからワンタップで記録できます。
        </p>
      ) : (
        <>
          <div className="favorite-chips">
            {shown.map((favorite) => (
              <button
                key={favorite.id}
                type="button"
                className="favorite-chip"
                onClick={() => onPick(favorite)}
                aria-label={`${favorite.name} ${favorite.kcal}kcal を${MEAL_TYPE_LABELS[mealType]}に記録`}
              >
                <span className="favorite-chip__name">{favorite.name}</span>
                <span className="favorite-chip__kcal">
                  <span className="number">{formatKcal(favorite.kcal)}</span> kcal
                </span>
              </button>
            ))}
          </div>
          {favorites.length > FAVORITES_SHOWN && (
            <button
              type="button"
              className="button button--text favorites__more"
              onClick={() => setShowAll(!showAll)}
            >
              {showAll ? '少なく表示' : `すべて表示（${favorites.length}件）`}
            </button>
          )}
        </>
      )}
    </section>
  )
}
