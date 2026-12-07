import { addDays, formatDateLabel, type DateKey } from '../lib/date'

interface Props {
  date: DateKey
  today: DateKey
  onChange: (date: DateKey) => void
}

/** ‹ 今日 › の日付の切り替え（未来の日付には進めない） */
export function DateSwitcher({ date, today, onChange }: Props) {
  return (
    <div className="date-switcher">
      <button
        type="button"
        className="date-switcher__button"
        onClick={() => onChange(addDays(date, -1))}
        aria-label="前の日"
      >
        ‹
      </button>
      <p className="date-switcher__label" aria-live="polite">
        {formatDateLabel(date, today)}
        {date !== today && (
          <button type="button" className="date-switcher__today" onClick={() => onChange(today)}>
            今日に戻る
          </button>
        )}
      </p>
      <button
        type="button"
        className="date-switcher__button"
        onClick={() => onChange(addDays(date, 1))}
        disabled={date >= today}
        aria-label="次の日"
      >
        ›
      </button>
    </div>
  )
}
