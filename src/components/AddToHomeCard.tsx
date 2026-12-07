import { useState } from 'react'
import { AddToHomeDialog } from './AddToHomeGuide'
import { RUNNING_AS_APP } from './runningAsApp'

/**
 * Safari のタブで開いているときだけ、画面の上に出す「ホーム画面に追加」のおすすめ。
 * ホーム画面のアプリとして開いているときは何も出さない。
 */
export function AddToHomeCard({ hasData }: { hasData: boolean }) {
  const [open, setOpen] = useState(false)
  if (RUNNING_AS_APP) return null

  return (
    <section className="add-home-card" aria-labelledby="add-home-card-title">
      <h2 className="add-home-card__title" id="add-home-card-title">
        ホーム画面に追加して使いましょう
      </h2>
      <p className="add-home-card__text">
        {hasData
          ? 'ホーム画面のアイコンから開くと、全画面で使え、電波がなくても開けます。Safari のまましばらく開かないと、記録が消えることがあります。'
          : 'ホーム画面のアイコンから開くと、全画面で使え、電波がなくても開けます。先にホーム画面に追加して、そのアイコンから始めてください。'}
      </p>
      <button
        type="button"
        className="button button--primary add-home-card__button"
        onClick={() => setOpen(true)}
      >
        ホーム画面に追加する方法
      </button>
      {open && <AddToHomeDialog hasData={hasData} onClose={() => setOpen(false)} />}
    </section>
  )
}
