import { ageAt } from './calc/energy'
import { isGoalBmiSafe, isPaceAllowed, MIN_BMI, minGoalWeightKg } from './calc/safety'
import { parseDecimal, roundTo1 } from './number'
import type { ActivityLevel, Profile, Sex, WeeklyPacePercent } from './types'

/** 入力欄の値（入力中は文字のまま持つ） */
export interface ProfileFormValues {
  heightCm: string
  sex: Sex | ''
  birthYear: string
  birthMonth: string
  currentWeightKg: string
  goalWeightKg: string
  activityLevel: ActivityLevel | ''
  weeklyPacePercent: WeeklyPacePercent
}

/** チェック済みの入力内容 */
export interface ProfileInput {
  heightCm: number
  sex: Sex
  birthYear: number
  birthMonth: number
  currentWeightKg: number
  goalWeightKg: number
  activityLevel: ActivityLevel
  weeklyPacePercent: WeeklyPacePercent
}

export type ProfileField = keyof ProfileFormValues
export type ProfileFormErrors = Partial<Record<ProfileField, string>>

export type ProfileFormResult =
  | { ok: true; value: ProfileInput }
  | { ok: false; errors: ProfileFormErrors }

export const EMPTY_PROFILE_FORM: ProfileFormValues = {
  heightCm: '',
  sex: '',
  birthYear: '',
  birthMonth: '',
  currentWeightKg: '',
  goalWeightKg: '',
  activityLevel: '',
  weeklyPacePercent: 0.5,
}

/** 入力できる範囲 */
export const PROFILE_LIMITS = {
  heightCm: { min: 100, max: 250 },
  weightKg: { min: 20, max: 300 },
  /** 計算式が大人向けのため */
  minAge: 18,
  maxAge: 100,
} as const

/** 入力欄の表示順（最初のエラーへ移動するときに使う） */
export const PROFILE_FIELD_ORDER: ProfileField[] = [
  'heightCm',
  'sex',
  'birthYear',
  'birthMonth',
  'currentWeightKg',
  'goalWeightKg',
  'activityLevel',
  'weeklyPacePercent',
]

function inRange(value: number, range: { min: number; max: number }): boolean {
  return value >= range.min && value <= range.max
}

export interface ValidateProfileOptions {
  /**
   * 目標体重が今の体重以上でもよいか（設定画面での変更用）。
   * 目標に届いたあとも、活動量などを変えられるようにするため。
   */
  allowGoalAtOrAboveCurrent?: boolean
}

/** 入力内容をチェックし、問題がなければ数値に変換して返す */
export function validateProfileForm(
  values: ProfileFormValues,
  now: Date,
  options: ValidateProfileOptions = {},
): ProfileFormResult {
  const errors: ProfileFormErrors = {}
  const { heightCm: hLimit, weightKg: wLimit } = PROFILE_LIMITS

  // 身長
  const heightRaw = parseDecimal(values.heightCm)
  let heightCm: number | null = null
  if (values.heightCm.trim() === '') errors.heightCm = '身長を入力してください'
  else if (heightRaw === null || !inRange(heightRaw, hLimit))
    errors.heightCm = `${hLimit.min}〜${hLimit.max}cm の範囲で入力してください`
  else heightCm = roundTo1(heightRaw)

  // 性別
  if (values.sex === '') errors.sex = '計算式が男女で異なるため、どちらかを選んでください'

  // 生まれた年・月
  const birthYear = parseDecimal(values.birthYear)
  const birthMonth = Number(values.birthMonth)
  if (values.birthYear.trim() === '') errors.birthYear = '生まれた年を入力してください'
  else if (birthYear === null || !Number.isInteger(birthYear) || values.birthYear.trim().length !== 4)
    errors.birthYear = '西暦4桁で入力してください（例: 1985）'
  if (!(Number.isInteger(birthMonth) && birthMonth >= 1 && birthMonth <= 12))
    errors.birthMonth = '生まれた月を選んでください'
  if (!errors.birthYear && !errors.birthMonth && birthYear !== null) {
    const age = ageAt(birthYear, birthMonth, now)
    if (age < PROFILE_LIMITS.minAge)
      errors.birthYear = `計算式が大人向けのため、${PROFILE_LIMITS.minAge}歳以上を対象にしています`
    else if (age > PROFILE_LIMITS.maxAge) errors.birthYear = '生まれた年を確かめてください'
  }

  // 現在の体重
  const currentRaw = parseDecimal(values.currentWeightKg)
  let currentWeightKg: number | null = null
  if (values.currentWeightKg.trim() === '') errors.currentWeightKg = '今の体重を入力してください'
  else if (currentRaw === null || !inRange(currentRaw, wLimit))
    errors.currentWeightKg = `${wLimit.min}〜${wLimit.max}kg の範囲で入力してください`
  else currentWeightKg = roundTo1(currentRaw)

  // 目標体重
  const goalRaw = parseDecimal(values.goalWeightKg)
  let goalWeightKg: number | null = null
  if (values.goalWeightKg.trim() === '') errors.goalWeightKg = '目標体重を入力してください'
  else if (goalRaw === null || !inRange(goalRaw, wLimit))
    errors.goalWeightKg = `${wLimit.min}〜${wLimit.max}kg の範囲で入力してください`
  else goalWeightKg = roundTo1(goalRaw)

  if (goalWeightKg !== null && heightCm !== null && !isGoalBmiSafe(goalWeightKg, heightCm)) {
    errors.goalWeightKg =
      `目標体重が BMI ${MIN_BMI} を下回るため、設定できません。` +
      `身長 ${heightCm}cm の場合は ${minGoalWeightKg(heightCm).toFixed(1)}kg 以上にしてください。` +
      `BMI ${MIN_BMI} 未満は「低体重」とされ、体への負担が心配されるためです。`
  } else if (
    !options.allowGoalAtOrAboveCurrent &&
    goalWeightKg !== null &&
    currentWeightKg !== null &&
    goalWeightKg >= currentWeightKg
  ) {
    errors.goalWeightKg = '目標体重は、今の体重より軽い値にしてください（減量の記録用のアプリです）'
  }

  // 活動レベル
  if (values.activityLevel === '') errors.activityLevel = 'いちばん近いものを選んでください'

  // 減量ペース
  if (!isPaceAllowed(values.weeklyPacePercent))
    errors.weeklyPacePercent = '1週間に体重の1%までのペースから選んでください'

  if (
    Object.keys(errors).length > 0 ||
    heightCm === null ||
    values.sex === '' ||
    birthYear === null ||
    currentWeightKg === null ||
    goalWeightKg === null ||
    values.activityLevel === ''
  ) {
    return { ok: false, errors }
  }

  return {
    ok: true,
    value: {
      heightCm,
      sex: values.sex,
      birthYear,
      birthMonth,
      currentWeightKg,
      goalWeightKg,
      activityLevel: values.activityLevel,
      weeklyPacePercent: values.weeklyPacePercent,
    },
  }
}

/** 保存済みのプロフィールを入力欄の値にする（設定画面での変更用） */
export function profileToFormValues(
  profile: Profile,
  currentWeightKg: number | null,
): ProfileFormValues {
  return {
    heightCm: String(profile.heightCm),
    sex: profile.sex,
    birthYear: String(profile.birthYear),
    birthMonth: String(profile.birthMonth),
    currentWeightKg: currentWeightKg === null ? '' : currentWeightKg.toFixed(1),
    goalWeightKg: profile.goalWeightKg.toFixed(1),
    activityLevel: profile.activityLevel,
    weeklyPacePercent: profile.weeklyPacePercent,
  }
}
