import { useState } from 'react'
import { TabBar, type TabId } from './components/TabBar'
import { UpdateBanner } from './components/UpdateBanner'
import { usePwaUpdate } from './components/usePwaUpdate'
import { HomeScreen } from './features/dashboard/HomeScreen'
import { MealScreen } from './features/meal/MealScreen'
import { OnboardingScreen } from './features/onboarding/OnboardingScreen'
import { SettingsScreen } from './features/settings/SettingsScreen'
import type { SettingsPage } from './features/settings/settingsPage'
import { WeightScreen } from './features/weight/WeightScreen'
import { getProfile } from './lib/profileRepo'
import { useLiveQuery } from './lib/useLiveQuery'

function App() {
  const [tab, setTab] = useState<TabId>('home')
  // 設定タブを開くたびに作り直す（key）。ホームのお知らせからは、書き出しのページを直接開く
  const [settingsStart, setSettingsStart] = useState<{ page: SettingsPage; key: number }>({
    page: 'menu',
    key: 0,
  })
  const profile = useLiveQuery(getProfile, [])
  const pwa = usePwaUpdate()

  const changeTab = (next: TabId, settingsPage: SettingsPage = 'menu') => {
    if (next === 'settings') setSettingsStart((s) => ({ page: settingsPage, key: s.key + 1 }))
    setTab(next)
    window.scrollTo(0, 0)
  }

  // 読み込み中は何も出さない（一瞬で終わるため）
  if (profile.status === 'loading') return null

  if (profile.status === 'error') {
    return (
      <main className="app__main app__main--no-tabs">
        <UpdateBanner pwa={pwa} />
        <section className="screen">
          <h1 className="screen__title">データを読み込めません</h1>
          <p className="screen__lead">
            この端末の保存領域を使えない状態です。Safari のプライベートブラウズでは保存できないため、通常のタブか、ホーム画面に追加したアプリから開いてください。
          </p>
        </section>
      </main>
    )
  }

  // プロフィールが未登録なら初回設定
  if (profile.value === null) {
    // 全データの削除のあと、初回設定を終えたらホームから始める
    if (tab !== 'home') setTab('home')
    return (
      <main className="app__main app__main--no-tabs">
        <UpdateBanner pwa={pwa} />
        <OnboardingScreen />
      </main>
    )
  }

  return (
    <div className="app">
      <main className="app__main">
        <UpdateBanner pwa={pwa} />
        {tab === 'home' && <HomeScreen onNavigate={changeTab} />}
        {tab === 'weight' && <WeightScreen />}
        {tab === 'meal' && <MealScreen onOpenApiKeySettings={() => changeTab('settings', 'apiKey')} />}
        {tab === 'settings' && (
          <SettingsScreen key={settingsStart.key} initialPage={settingsStart.page} />
        )}
      </main>
      <TabBar current={tab} onChange={changeTab} />
    </div>
  )
}

export default App
