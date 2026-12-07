import { useState } from 'react'
import { Screen } from '../../components/Screen'
import { FavoritesManager } from './FavoritesManager'

type SettingsPage = 'menu' | 'favorites'

/** 設定（項目は今後のステップで増える） */
export function SettingsScreen() {
  const [page, setPage] = useState<SettingsPage>('menu')

  const open = (next: SettingsPage) => {
    setPage(next)
    window.scrollTo(0, 0)
  }

  if (page === 'favorites') return <FavoritesManager onBack={() => open('menu')} />

  return (
    <Screen title="設定">
      <ul className="menu-list">
        <li>
          <button type="button" className="menu-list__item" onClick={() => open('favorites')}>
            <span>お気に入りの管理</span>
            <span className="menu-list__chevron" aria-hidden="true">
              ›
            </span>
          </button>
        </li>
      </ul>
      <p className="placeholder settings__later">
        目標の変更やデータの書き出しは、今後ここに追加します。
      </p>
    </Screen>
  )
}
