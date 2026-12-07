import { describe, expect, it } from 'vitest'
import {
  EMPTY_PROFILE_FORM,
  profileToFormValues,
  validateProfileForm,
  type ProfileFormValues,
} from './profileForm'
import type { Profile } from './types'

const NOW = new Date(2026, 11, 7) // 2026年12月7日

const VALID: ProfileFormValues = {
  heightCm: '170',
  sex: 'male',
  birthYear: '1985',
  birthMonth: '4',
  currentWeightKg: '72.3',
  goalWeightKg: '65',
  activityLevel: 'normal',
  weeklyPacePercent: 0.5,
}

function errorsOf(values: ProfileFormValues) {
  const result = validateProfileForm(values, NOW)
  return result.ok ? {} : result.errors
}

describe('validateProfileForm', () => {
  it('正しい入力は数値に変換される', () => {
    const result = validateProfileForm(VALID, NOW)
    expect(result).toEqual({
      ok: true,
      value: {
        heightCm: 170,
        sex: 'male',
        birthYear: 1985,
        birthMonth: 4,
        currentWeightKg: 72.3,
        goalWeightKg: 65,
        activityLevel: 'normal',
        weeklyPacePercent: 0.5,
      },
    })
  })

  it('全角数字でも入力できる', () => {
    const result = validateProfileForm({ ...VALID, heightCm: '１７０', currentWeightKg: '７２．３' }, NOW)
    expect(result.ok).toBe(true)
  })

  it('体重は 0.1kg 単位に丸める', () => {
    const result = validateProfileForm({ ...VALID, currentWeightKg: '72.34' }, NOW)
    expect(result.ok && result.value.currentWeightKg).toBe(72.3)
  })

  it('何も入力していないと、必要な欄すべてにメッセージが出る', () => {
    const errors = errorsOf(EMPTY_PROFILE_FORM)
    expect(Object.keys(errors).sort()).toEqual(
      [
        'activityLevel',
        'birthMonth',
        'birthYear',
        'currentWeightKg',
        'goalWeightKg',
        'heightCm',
        'sex',
      ].sort(),
    )
  })

  it('身長が範囲外ならメッセージが出る', () => {
    expect(errorsOf({ ...VALID, heightCm: '99' }).heightCm).toBeDefined()
    expect(errorsOf({ ...VALID, heightCm: '100' }).heightCm).toBeUndefined()
  })

  it('目標体重が BMI 18.5 未満なら設定できず、下限の値を案内する', () => {
    const errors = errorsOf({ ...VALID, goalWeightKg: '53.4' })
    expect(errors.goalWeightKg).toContain('53.5kg 以上')
  })

  it('目標体重が BMI 18.5 ちょうどなら設定できる', () => {
    expect(validateProfileForm({ ...VALID, goalWeightKg: '53.5' }, NOW).ok).toBe(true)
  })

  it('目標体重が今の体重以上なら設定できない', () => {
    expect(errorsOf({ ...VALID, goalWeightKg: '72.3' }).goalWeightKg).toContain('軽い値')
    expect(errorsOf({ ...VALID, goalWeightKg: '80' }).goalWeightKg).toContain('軽い値')
  })

  it('18歳になる月からは使える', () => {
    expect(validateProfileForm({ ...VALID, birthYear: '2008', birthMonth: '12' }, NOW).ok).toBe(
      true,
    )
  })

  it('18歳未満は対象外', () => {
    expect(errorsOf({ ...VALID, birthYear: '2009', birthMonth: '1' }).birthYear).toContain(
      '18歳以上',
    )
  })

  it('生まれた年は西暦4桁', () => {
    expect(errorsOf({ ...VALID, birthYear: '85' }).birthYear).toContain('西暦4桁')
  })

  it('上限を超える減量ペースは受け付けない', () => {
    const values = { ...VALID, weeklyPacePercent: 2 } as unknown as ProfileFormValues
    expect(errorsOf(values).weeklyPacePercent).toBeDefined()
  })
})

describe('validateProfileForm（設定画面での変更）', () => {
  const options = { allowGoalAtOrAboveCurrent: true }

  it('目標に届いたあとは、目標が今の体重以上でも保存できる', () => {
    expect(validateProfileForm({ ...VALID, goalWeightKg: '72.3' }, NOW, options).ok).toBe(true)
    expect(validateProfileForm({ ...VALID, goalWeightKg: '73' }, NOW, options).ok).toBe(true)
  })

  it('BMI 18.5 未満の目標は、変更でも設定できない', () => {
    const result = validateProfileForm({ ...VALID, goalWeightKg: '53.4' }, NOW, options)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.errors.goalWeightKg).toContain('BMI 18.5')
  })

  it('ペースの上限も、変更でも同じ', () => {
    const result = validateProfileForm(
      { ...VALID, weeklyPacePercent: 1.5 as ProfileFormValues['weeklyPacePercent'] },
      NOW,
      options,
    )
    expect(result.ok).toBe(false)
  })
})

describe('profileToFormValues', () => {
  const profile: Profile = {
    id: 'me',
    heightCm: 170,
    sex: 'male',
    birthYear: 1985,
    birthMonth: 4,
    activityLevel: 'normal',
    goalWeightKg: 65,
    weeklyPacePercent: 0.75,
    createdAt: 0,
    updatedAt: 0,
  }

  it('保存済みの値を入力欄の文字にする（体重は小数第1位まで）', () => {
    expect(profileToFormValues(profile, 72.46)).toEqual({
      heightCm: '170',
      sex: 'male',
      birthYear: '1985',
      birthMonth: '4',
      currentWeightKg: '72.5',
      goalWeightKg: '65.0',
      activityLevel: 'normal',
      weeklyPacePercent: 0.75,
    })
  })

  it('体重の記録がなければ、今の体重は空欄', () => {
    expect(profileToFormValues(profile, null).currentWeightKg).toBe('')
  })

  it('入力欄に戻した値は、そのままチェックを通る', () => {
    const result = validateProfileForm(profileToFormValues(profile, 72.3), NOW)
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.value.goalWeightKg).toBe(65)
  })
})
