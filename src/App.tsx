import { useState } from 'react'
import { TabBar, type TabId } from './components/TabBar'
import { HomeScreen } from './features/dashboard/HomeScreen'
import { MealScreen } from './features/meal/MealScreen'
import { SettingsScreen } from './features/settings/SettingsScreen'
import { WeightScreen } from './features/weight/WeightScreen'

function App() {
  const [tab, setTab] = useState<TabId>('home')

  const changeTab = (next: TabId) => {
    setTab(next)
    window.scrollTo(0, 0)
  }

  return (
    <div className="app">
      <main className="app__main">
        {tab === 'home' && <HomeScreen />}
        {tab === 'weight' && <WeightScreen />}
        {tab === 'meal' && <MealScreen />}
        {tab === 'settings' && <SettingsScreen />}
      </main>
      <TabBar current={tab} onChange={changeTab} />
    </div>
  )
}

export default App
