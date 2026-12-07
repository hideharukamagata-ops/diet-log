import { useState } from 'react'
import { Screen } from '../../components/Screen'
import { Toast } from '../../components/Toast'
import { useToast } from '../../components/useToast'
import { getProfile } from '../../lib/profileRepo'
import { useLiveQuery } from '../../lib/useLiveQuery'
import { DeleteAllData } from './DeleteAllData'
import { FavoritesManager } from './FavoritesManager'
import { ProfileEditor } from './ProfileEditor'

type SettingsPage = 'menu' | 'profile' | 'favorites' | 'delete'

/** 設定 */
export function SettingsScreen() {
  const [page, setPage] = useState<SettingsPage>('menu')
  const profile = useLiveQuery(getProfile, [])
  const toast = useToast()

  const open = (next: SettingsPage) => {
    setPage(next)
    window.scrollTo(0, 0)
  }

  if (page === 'profile')
    return (
      <ProfileEditor
        onBack={() => open('menu')}
        onSaved={() => {
          open('menu')
          toast.show('目標・プロフィールを保存しました')
        }}
      />
    )
  if (page === 'favorites') return <FavoritesManager onBack={() => open('menu')} />
  if (page === 'delete') return <DeleteAllData onBack={() => open('menu')} />

  const p = profile.status === 'ready' ? profile.value : null

  return (
    <Screen title="設定">
      <ul className="menu-list">
        <li>
          <button type="button" className="menu-list__item" onClick={() => open('profile')}>
            <span className="menu-list__text">
              目標・プロフィール
              {p && (
                <span className="menu-list__sub">
                  目標 <span className="number">{p.goalWeightKg.toFixed(1)}</span> kg・週に体重の{' '}
                  <span className="number">{p.weeklyPacePercent}</span>%
                </span>
              )}
            </span>
            <span className="menu-list__chevron" aria-hidden="true">
              ›
            </span>
          </button>
        </li>
        <li>
          <button type="button" className="menu-list__item" onClick={() => open('favorites')}>
            <span className="menu-list__text">お気に入りの管理</span>
            <span className="menu-list__chevron" aria-hidden="true">
              ›
            </span>
          </button>
        </li>
      </ul>

      <ul className="menu-list settings__danger">
        <li>
          <button
            type="button"
            className="menu-list__item menu-list__item--caution"
            onClick={() => open('delete')}
          >
            <span className="menu-list__text">すべてのデータを削除</span>
            <span className="menu-list__chevron" aria-hidden="true">
              ›
            </span>
          </button>
        </li>
      </ul>

      <p className="settings__disclaimer">
        このアプリの目安カロリーや目標の時期は、一般的な計算式から出した目安です。医療アドバイスではありません。治療中の病気がある方や、妊娠中・授乳中の方は、医師に相談してください。
      </p>
      <Toast toast={toast.toast} onHide={toast.hide} />
    </Screen>
  )
}
