import { useState } from 'react'
import { AddToHomeDialog } from '../../components/AddToHomeGuide'
import { RUNNING_AS_APP } from '../../components/runningAsApp'
import { Screen } from '../../components/Screen'
import { Toast } from '../../components/Toast'
import { useToast } from '../../components/useToast'
import { getApiKeyStatus } from '../../lib/apiKeyRepo'
import { getExportStatus } from '../../lib/dataRepo'
import { formatMonthDay, toDateKey, todayKey } from '../../lib/date'
import { getProfile } from '../../lib/profileRepo'
import { useLiveQuery } from '../../lib/useLiveQuery'
import { ApiKeyScreen } from './ApiKeyScreen'
import { BackupScreen } from './BackupScreen'
import { DeleteAllData } from './DeleteAllData'
import { FavoritesManager } from './FavoritesManager'
import { ProfileEditor } from './ProfileEditor'
import type { SettingsPage } from './settingsPage'

interface Props {
  /** 最初に開くページ（ホームのお知らせから「書き出し」を直接開くときに使う） */
  initialPage?: SettingsPage
}

/** 設定 */
export function SettingsScreen({ initialPage = 'menu' }: Props) {
  const [page, setPage] = useState<SettingsPage>(initialPage)
  const [addHomeOpen, setAddHomeOpen] = useState(false)
  const profile = useLiveQuery(getProfile, [])
  const exportStatus = useLiveQuery(getExportStatus, [])
  const apiKey = useLiveQuery(getApiKeyStatus, [])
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
  if (page === 'backup') return <BackupScreen onBack={() => open('menu')} />
  if (page === 'favorites') return <FavoritesManager onBack={() => open('menu')} />
  if (page === 'apiKey') return <ApiKeyScreen onBack={() => open('menu')} />
  if (page === 'delete')
    return <DeleteAllData onBack={() => open('menu')} onOpenBackup={() => open('backup')} />

  const p = profile.status === 'ready' ? profile.value : null
  const lastExportAt = exportStatus.status === 'ready' ? exportStatus.value.lastExportAt : null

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
          <button type="button" className="menu-list__item" onClick={() => open('backup')}>
            <span className="menu-list__text">
              データの書き出し・読み込み
              {exportStatus.status === 'ready' && (
                <span className="menu-list__sub">
                  {lastExportAt === null
                    ? 'まだ書き出していません'
                    : `前回の書き出し ${formatMonthDay(toDateKey(new Date(lastExportAt)), todayKey())}`}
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
        <li>
          <button type="button" className="menu-list__item" onClick={() => open('apiKey')}>
            <span className="menu-list__text">
              写真解析の API キー
              {apiKey.status === 'ready' && (
                <span className="menu-list__sub">
                  {apiKey.value === null ? (
                    'まだ登録していません'
                  ) : (
                    <>
                      登録済み（末尾 <span className="number">{apiKey.value.last4}</span>）
                    </>
                  )}
                </span>
              )}
            </span>
            <span className="menu-list__chevron" aria-hidden="true">
              ›
            </span>
          </button>
        </li>
      </ul>

      <ul className="menu-list">
        <li>
          <button type="button" className="menu-list__item" onClick={() => setAddHomeOpen(true)}>
            <span className="menu-list__text">
              ホーム画面に追加
              <span className="menu-list__sub">
                {RUNNING_AS_APP ? 'ホーム画面のアプリで開いています' : 'Safari で開いています'}
              </span>
            </span>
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
      {addHomeOpen && <AddToHomeDialog hasData onClose={() => setAddHomeOpen(false)} />}
      <Toast toast={toast.toast} onHide={toast.hide} />
    </Screen>
  )
}
