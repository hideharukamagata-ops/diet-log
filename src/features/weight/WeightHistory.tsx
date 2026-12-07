import { useState } from 'react'
import { formatDateLabel, type DateKey } from '../../lib/date'
import { formatDiff, withDiffs, type WeightPoint } from '../../lib/weight'

const PAGE_SIZE = 30

interface Props {
  entries: readonly WeightPoint[]
  today: DateKey
  selected: DateKey
  onSelect: (date: DateKey) => void
}

/** 体重の履歴（新しい順）。タップするとその日の記録を直せる */
export function WeightHistory({ entries, today, selected, onSelect }: Props) {
  const [limit, setLimit] = useState(PAGE_SIZE)
  const rows = withDiffs(entries)

  if (rows.length === 0) {
    return (
      <section className="history" aria-labelledby="weight-history-title">
        <h2 className="section-title" id="weight-history-title">
          これまでの記録
        </h2>
        <p className="placeholder">まだ記録がありません。上で今日の体重を記録できます。</p>
      </section>
    )
  }

  return (
    <section className="history" aria-labelledby="weight-history-title">
      <h2 className="section-title" id="weight-history-title">
        これまでの記録
      </h2>
      <ul className="history__list">
        {rows.slice(0, limit).map((row) => (
          <li key={row.date}>
            <button
              type="button"
              className="history__row"
              aria-current={row.date === selected ? 'true' : undefined}
              onClick={() => onSelect(row.date)}
            >
              <span className="history__date">{formatDateLabel(row.date, today)}</span>
              <span className="history__value">
                <span className="number">{row.weightKg.toFixed(1)}</span> kg
              </span>
              <span className="history__diff">
                {row.diffKg === null ? (
                  ''
                ) : (
                  <>
                    <span className="visually-hidden">前回から</span>
                    <span className="number">{formatDiff(row.diffKg)}</span>
                  </>
                )}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {rows.length > limit && (
        <button
          type="button"
          className="button button--secondary history__more"
          onClick={() => setLimit(limit + PAGE_SIZE)}
        >
          もっと見る
        </button>
      )}
    </section>
  )
}
