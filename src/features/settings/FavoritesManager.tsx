import { useState } from 'react'
import { Toast } from '../../components/Toast'
import { useToast } from '../../components/useToast'
import { listFavorites } from '../../lib/favoriteRepo'
import { formatKcal } from '../../lib/meal'
import type { Favorite } from '../../lib/types'
import { useLiveQuery } from '../../lib/useLiveQuery'
import { FavoriteEditDialog } from './FavoriteEditDialog'

interface Props {
  onBack: () => void
}

/** 設定 > お気に入りの管理（よく使う順の一覧。タップで直す・外す） */
export function FavoritesManager({ onBack }: Props) {
  const favorites = useLiveQuery(listFavorites, [])
  const [editing, setEditing] = useState<Favorite | null>(null)
  const toast = useToast()
  const list = favorites.status === 'ready' ? favorites.value : []

  return (
    <section className="screen">
      <button type="button" className="back-button" onClick={onBack}>
        ‹ 設定
      </button>
      <h1 className="screen__title">お気に入りの管理</h1>

      {favorites.status === 'ready' && list.length === 0 ? (
        <p className="placeholder">
          お気に入りはまだありません。食事の画面で「お気に入りにも追加」にチェックして記録するか、記録の☆を押すと追加できます。
        </p>
      ) : (
        <>
          <p className="screen__lead">よく使う順に並んでいます。タップすると品名や kcal を直せます。</p>
          <ul className="history__list">
            {list.map((favorite) => (
              <li key={favorite.id}>
                <button type="button" className="meal-row" onClick={() => setEditing(favorite)}>
                  <span className="meal-row__name">
                    {favorite.name}
                    <span className="meal-row__sub">{favorite.useCount}回 使用</span>
                  </span>
                  <span className="meal-row__kcal">
                    <span className="number">{formatKcal(favorite.kcal)}</span> kcal
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {editing && (
        <FavoriteEditDialog
          key={editing.id}
          favorite={editing}
          onClose={() => setEditing(null)}
          onDone={(message) => {
            setEditing(null)
            toast.show(message)
          }}
        />
      )}
      <Toast toast={toast.toast} onHide={toast.hide} />
    </section>
  )
}
