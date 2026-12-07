import type { DateKey } from './date'

export type Sex = 'male' | 'female'

/** 活動レベル（身体活動レベル 低い1.50 / ふつう1.75 / 高い2.00） */
export type ActivityLevel = 'low' | 'normal' | 'high'

/** 減量ペース: 1週間に体重の何%を減らすか（上限1%） */
export type WeeklyPacePercent = 0.25 | 0.5 | 0.75 | 1

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack'

export type MealSource = 'manual' | 'favorite' | 'photo'

/** 日時はすべてミリ秒のUNIX時刻（エクスポートしやすいように数値で持つ） */
export type Timestamp = number

/** プロフィールと目標（1行だけ。id は常に 'me'） */
export interface Profile {
  id: 'me'
  heightCm: number
  sex: Sex
  /** 年齢は生まれた年と月から毎回計算する */
  birthYear: number
  birthMonth: number
  activityLevel: ActivityLevel
  goalWeightKg: number
  weeklyPacePercent: WeeklyPacePercent
  createdAt: Timestamp
  updatedAt: Timestamp
}

/** 体重の記録（1日1件。date が主キー） */
export interface WeightEntry {
  date: DateKey
  /** 0.1kg単位 */
  weightKg: number
  createdAt: Timestamp
  updatedAt: Timestamp
}

/** 食事の記録 */
export interface MealEntry {
  id: number
  date: DateKey
  mealType: MealType
  name: string
  /** 整数 */
  kcal: number
  source: MealSource
  createdAt: Timestamp
}

/** お気に入りの食事 */
export interface Favorite {
  id: number
  name: string
  kcal: number
  useCount: number
  lastUsedAt: Timestamp
  createdAt: Timestamp
}

export type SettingKey = 'geminiApiKey' | 'lastExportAt' | 'firstUsedAt' | 'photoUsage'

/** キーと値の組で持つ設定 */
export interface Setting {
  key: SettingKey
  value: string | number
}
