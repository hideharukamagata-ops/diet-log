import { describedBy } from '../../components/describedBy'
import { Field } from '../../components/Field'
import { CONFIDENCE_LABELS, type EditableItem, type ItemErrors } from '../../lib/photoEstimate'

interface Props {
  item: EditableItem
  errors: ItemErrors | undefined
  onChange: (item: EditableItem) => void
  onDelete: () => void
}

/** 推定した料理1品の編集（料理名・量・kcal、削除） */
export function PhotoItemEditor({ item, errors, onChange, onDelete }: Props) {
  const low = item.confidence === 'low'
  const id = (name: string) => `${item.key}-${name}`
  const displayName = item.name.trim() || '料理'

  return (
    <li className="photo-item" data-low={low || undefined}>
      <div className="photo-item__head">
        {low && <span className="photo-item__badge">要確認</span>}
        <span className="photo-item__meta">
          推定 <span className="number">{item.kcalMin.toLocaleString('ja-JP')}</span>〜
          <span className="number">{item.kcalMax.toLocaleString('ja-JP')}</span> kcal・確信度{' '}
          {CONFIDENCE_LABELS[item.confidence]}
        </span>
        <button
          type="button"
          className="photo-item__delete"
          onClick={onDelete}
          aria-label={`${displayName}を一覧から削除`}
        >
          削除
        </button>
      </div>
      {low && <p className="photo-item__low-note">量や料理名が合っているか、確かめてください。</p>}

      <Field id={id('name')} label="料理名" error={errors?.name}>
        <div className="input-box" data-invalid={!!errors?.name || undefined}>
          <input
            id={id('name')}
            className="input-box__input input-box__input--text"
            type="text"
            autoComplete="off"
            value={item.name}
            onChange={(e) => onChange({ ...item, name: e.target.value })}
            aria-invalid={!!errors?.name || undefined}
            aria-describedby={describedBy(id('name'), false, errors?.name)}
          />
        </div>
      </Field>
      <div className="field-row">
        <Field id={id('amount')} label="量">
          <div className="input-box">
            <input
              id={id('amount')}
              className="input-box__input input-box__input--text"
              type="text"
              autoComplete="off"
              placeholder="例: 茶碗1杯"
              value={item.amount}
              onChange={(e) => onChange({ ...item, amount: e.target.value })}
            />
          </div>
        </Field>
        <Field id={id('kcal')} label="カロリー" error={errors?.kcal}>
          <div className="input-box" data-invalid={!!errors?.kcal || undefined}>
            <input
              id={id('kcal')}
              className="input-box__input number"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={item.kcal}
              onChange={(e) => onChange({ ...item, kcal: e.target.value })}
              aria-invalid={!!errors?.kcal || undefined}
              aria-describedby={describedBy(id('kcal'), false, errors?.kcal)}
            />
            <span className="input-box__unit">kcal</span>
          </div>
        </Field>
      </div>
    </li>
  )
}
