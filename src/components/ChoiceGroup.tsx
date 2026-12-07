export interface Choice<T extends string | number> {
  value: T
  label: string
  description?: string
}

interface Props<T extends string | number> {
  /** 最初の選択肢の id にもなる（エラー時にフォーカスを移すため） */
  id: string
  name: string
  choices: readonly Choice<T>[]
  value: T | ''
  onChange: (value: T) => void
  /** row: 横に並べる（短い選択肢）/ column: 縦に並べる（説明つき） */
  layout?: 'row' | 'column'
  invalid?: boolean
  describedBy?: string
}

/** 大きく押しやすいラジオボタンのまとまり */
export function ChoiceGroup<T extends string | number>({
  id,
  name,
  choices,
  value,
  onChange,
  layout = 'column',
  invalid = false,
  describedBy,
}: Props<T>) {
  return (
    <div
      className={`choices choices--${layout}`}
      role="radiogroup"
      aria-labelledby={`${id}-label`}
      aria-describedby={describedBy}
      aria-invalid={invalid || undefined}
    >
      {choices.map((choice, index) => (
        <label key={String(choice.value)} className="choice">
          <input
            id={index === 0 ? id : undefined}
            className="choice__input"
            type="radio"
            name={name}
            value={String(choice.value)}
            checked={value === choice.value}
            onChange={() => onChange(choice.value)}
          />
          <span className="choice__body">
            <span className="choice__label">{choice.label}</span>
            {choice.description && (
              <span className="choice__description">{choice.description}</span>
            )}
          </span>
        </label>
      ))}
    </div>
  )
}
