import { useRef } from 'react'
import { ChoiceGroup, type Choice } from '../../components/ChoiceGroup'
import { describedBy } from '../../components/describedBy'
import { Field } from '../../components/Field'
import { MEAL_LIMITS, MEAL_TYPE_LABELS, MEAL_TYPES, type MealFormErrors, type MealFormValues } from '../../lib/meal'
import type { MealType } from '../../lib/types'

const MEAL_TYPE_CHOICES: Choice<MealType>[] = MEAL_TYPES.map((t) => ({
  value: t,
  label: MEAL_TYPE_LABELS[t],
}))

interface MealTypeProps {
  /** 同じ画面に2つ置くとき（記録用と編集用）に id がぶつからないようにする */
  idPrefix: string
  mealType: MealType
  onMealTypeChange: (mealType: MealType) => void
}

/** 朝・昼・夕・間食の選択 */
export function MealTypeField({ idPrefix, mealType, onMealTypeChange }: MealTypeProps) {
  const id = `${idPrefix}-mealType`
  return (
    <Field id={id} label="区分" group>
      <ChoiceGroup
        id={id}
        name={id}
        layout="row"
        choices={MEAL_TYPE_CHOICES}
        value={mealType}
        onChange={onMealTypeChange}
      />
    </Field>
  )
}

interface Props {
  idPrefix: string
  values: MealFormValues
  errors: MealFormErrors
  onChange: (values: MealFormValues) => void
}

/** 品名・kcal の入力欄（記録と編集で共通） */
export function MealFields({ idPrefix, values, errors, onChange }: Props) {
  const kcalRef = useRef<HTMLInputElement>(null)
  const id = (name: string) => `${idPrefix}-${name}`

  return (
    <>

      <Field id={id('name')} label="品名" error={errors.name}>
        <div className="input-box" data-invalid={!!errors.name || undefined}>
          <input
            id={id('name')}
            className="input-box__input input-box__input--text"
            type="text"
            autoComplete="off"
            enterKeyHint="next"
            maxLength={MEAL_LIMITS.nameMaxLength + 10}
            placeholder="例: 鮭おにぎり"
            value={values.name}
            onChange={(e) => onChange({ ...values, name: e.target.value })}
            onKeyDown={(e) => {
              // キーボードの「次へ」で kcal の欄に移る
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                e.preventDefault()
                kcalRef.current?.focus()
              }
            }}
            aria-invalid={!!errors.name || undefined}
            aria-describedby={describedBy(id('name'), false, errors.name)}
          />
        </div>
      </Field>

      <Field id={id('kcal')} label="カロリー" error={errors.kcal}>
        <div className="input-box" data-invalid={!!errors.kcal || undefined}>
          <input
            ref={kcalRef}
            id={id('kcal')}
            className="input-box__input number"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            enterKeyHint="done"
            placeholder="例: 180"
            value={values.kcal}
            onChange={(e) => onChange({ ...values, kcal: e.target.value })}
            aria-invalid={!!errors.kcal || undefined}
            aria-describedby={describedBy(id('kcal'), false, errors.kcal)}
          />
          <span className="input-box__unit">kcal</span>
        </div>
      </Field>
    </>
  )
}
