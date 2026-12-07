import type { ReactNode } from 'react'

export type TabId = 'home' | 'weight' | 'meal' | 'settings'

interface Tab {
  id: TabId
  label: string
  icon: ReactNode
}

// アイコンは線だけのシンプルなSVG（外部ライブラリは使わない）
const TABS: Tab[] = [
  {
    id: 'home',
    label: 'ホーム',
    icon: <path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" />,
  },
  {
    id: 'weight',
    label: '体重',
    icon: (
      <>
        <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
        <path d="M8 10.5a5 5 0 0 1 8 0" />
        <path d="M12 11.5 13.6 8.6" />
      </>
    ),
  },
  {
    id: 'meal',
    label: '食事',
    icon: (
      <>
        <path d="M3.5 12h17a8.5 8.5 0 0 1-17 0z" />
        <path d="M10 4c-1 1.2 1 2.3 0 4.5M14 4c-1 1.2 1 2.3 0 4.5" />
      </>
    ),
  },
  {
    id: 'settings',
    label: '設定',
    icon: (
      <>
        <path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1" />
        <circle cx="15" cy="7" r="2" />
        <circle cx="9" cy="12" r="2" />
        <circle cx="17" cy="17" r="2" />
      </>
    ),
  },
]

interface Props {
  current: TabId
  onChange: (tab: TabId) => void
}

export function TabBar({ current, onChange }: Props) {
  return (
    <nav className="tab-bar" aria-label="画面の切り替え">
      {TABS.map((tab) => (
        <button
          key={tab.id}
          type="button"
          className="tab-bar__item"
          aria-current={tab.id === current ? 'page' : undefined}
          onClick={() => onChange(tab.id)}
        >
          <svg
            className="tab-bar__icon"
            viewBox="0 0 24 24"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {tab.icon}
          </svg>
          <span className="tab-bar__label">{tab.label}</span>
        </button>
      ))}
    </nav>
  )
}
