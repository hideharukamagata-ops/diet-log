import { isGoalBmiSafe, isPaceAllowed } from './calc/safety'
import { daysBetween, toDateKey, type DateKey } from './date'
import { MEAL_LIMITS, MEAL_TYPES } from './meal'
import { PROFILE_LIMITS } from './profileForm'
import type { Favorite, MealEntry, MealSource, Profile, WeightEntry } from './types'

/**
 * データの書き出し（バックアップ）と読み込みのための、DB に触らない処理。
 * ファイルは JSON。API キーは含めない。
 */

export const BACKUP_APP = 'taiju-memo'
export const BACKUP_VERSION = 1

/** 読み込めるファイルの大きさの上限（これより大きいファイルは書き出しファイルではないとみなす） */
export const BACKUP_MAX_BYTES = 10 * 1024 * 1024

/** 前回の書き出しからこの日数がたったら、ホームで知らせる */
export const EXPORT_REMIND_DAYS = 7

export interface BackupData {
  profile: Profile
  weights: WeightEntry[]
  meals: MealEntry[]
  favorites: Favorite[]
  /** 使い始めた日時（なければ null） */
  firstUsedAt: number | null
}

export interface BackupFile {
  app: typeof BACKUP_APP
  version: typeof BACKUP_VERSION
  /** 書き出した日時（ISO 8601） */
  exportedAt: string
  data: BackupData
}

/** 書き出すファイルの中身を作る */
export function buildBackup(data: BackupData, now: Date): BackupFile {
  return { app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: now.toISOString(), data }
}

/** 書き出すファイルの名前（例: taiju-memo-2026-12-07.json） */
export function backupFileName(now: Date): string {
  return `${BACKUP_APP}-${toDateKey(now)}.json`
}

export interface BackupCounts {
  weights: number
  meals: number
  favorites: number
}

export function countBackup(data: BackupData): BackupCounts {
  return { weights: data.weights.length, meals: data.meals.length, favorites: data.favorites.length }
}

export type ParseBackupResult =
  | { ok: true; data: BackupData; exportedAt: Date }
  | { ok: false; error: string }

// ---------- 読み込むファイルのチェック ----------

type Obj = Record<string, unknown>

const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const isInt = (v: unknown): v is number => Number.isInteger(v)
const inRange = (v: unknown, min: number, max: number): v is number => isNum(v) && v >= min && v <= max
const isTimestamp = (v: unknown): v is number => isInt(v) && (v as number) >= 0

/** 実在する日付の "YYYY-MM-DD" か */
function isDateKey(v: unknown): v is DateKey {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false
  const [y, m, d] = v.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d
}

/** 0.1kg 単位にそろえる（小数の誤差を消す） */
const round1 = (v: number) => Math.round(v * 10) / 10

class BrokenError extends Error {}

/** 壊れている所を「体重の記録の3件目」のように伝える */
function broken(where: string): never {
  throw new BrokenError(where)
}

function readProfile(v: unknown): Profile {
  if (!isObj(v)) broken('目標・プロフィール')
  const { min: hMin, max: hMax } = PROFILE_LIMITS.heightCm
  const { min: wMin, max: wMax } = PROFILE_LIMITS.weightKg
  if (
    !inRange(v.heightCm, hMin, hMax) ||
    (v.sex !== 'male' && v.sex !== 'female') ||
    !isInt(v.birthYear) ||
    !inRange(v.birthYear, 1900, 2100) ||
    !isInt(v.birthMonth) ||
    !inRange(v.birthMonth, 1, 12) ||
    (v.activityLevel !== 'low' && v.activityLevel !== 'normal' && v.activityLevel !== 'high') ||
    !inRange(v.goalWeightKg, wMin, wMax) ||
    !isNum(v.weeklyPacePercent) ||
    !isTimestamp(v.createdAt) ||
    !isTimestamp(v.updatedAt)
  )
    broken('目標・プロフィール')
  // 手で書き換えたファイルでも、安全ルールは守る
  if (!isPaceAllowed(v.weeklyPacePercent)) broken('目標・プロフィール（減量のペース）')
  if (!isGoalBmiSafe(v.goalWeightKg, v.heightCm)) broken('目標・プロフィール（目標体重が BMI 18.5 未満）')
  return {
    id: 'me',
    heightCm: round1(v.heightCm),
    sex: v.sex,
    birthYear: v.birthYear,
    birthMonth: v.birthMonth,
    activityLevel: v.activityLevel,
    goalWeightKg: round1(v.goalWeightKg),
    weeklyPacePercent: v.weeklyPacePercent,
    createdAt: v.createdAt,
    updatedAt: v.updatedAt,
  }
}

function readList<T>(v: unknown, label: string, readItem: (item: unknown) => T | null): T[] {
  if (!Array.isArray(v)) broken(label)
  return v.map((item, i) => readItem(item) ?? broken(`${label}の${i + 1}件目`))
}

function readWeight(v: unknown): WeightEntry | null {
  const { min, max } = PROFILE_LIMITS.weightKg
  if (!isObj(v) || !isDateKey(v.date) || !inRange(v.weightKg, min, max)) return null
  if (!isTimestamp(v.createdAt) || !isTimestamp(v.updatedAt)) return null
  return { date: v.date, weightKg: round1(v.weightKg), createdAt: v.createdAt, updatedAt: v.updatedAt }
}

const MEAL_SOURCES: readonly MealSource[] = ['manual', 'favorite', 'photo']

function readName(v: unknown): string | null {
  if (typeof v !== 'string') return null
  const name = v.trim()
  return name.length > 0 && name.length <= MEAL_LIMITS.nameMaxLength ? name : null
}

function readKcal(v: unknown): number | null {
  const { min, max } = MEAL_LIMITS.kcal
  return isInt(v) && inRange(v, min, max) ? v : null
}

function readMeal(v: unknown): MealEntry | null {
  if (!isObj(v) || !isInt(v.id) || (v.id as number) < 1 || !isDateKey(v.date)) return null
  if (!MEAL_TYPES.includes(v.mealType as MealEntry['mealType'])) return null
  if (!MEAL_SOURCES.includes(v.source as MealSource)) return null
  const name = readName(v.name)
  const kcal = readKcal(v.kcal)
  if (name === null || kcal === null || !isTimestamp(v.createdAt)) return null
  return {
    id: v.id as number,
    date: v.date,
    mealType: v.mealType as MealEntry['mealType'],
    name,
    kcal,
    source: v.source as MealSource,
    createdAt: v.createdAt,
  }
}

function readFavorite(v: unknown): Favorite | null {
  if (!isObj(v) || !isInt(v.id) || (v.id as number) < 1) return null
  const name = readName(v.name)
  const kcal = readKcal(v.kcal)
  if (name === null || kcal === null) return null
  if (!isInt(v.useCount) || (v.useCount as number) < 0) return null
  if (!isTimestamp(v.lastUsedAt) || !isTimestamp(v.createdAt)) return null
  return {
    id: v.id as number,
    name,
    kcal,
    useCount: v.useCount as number,
    lastUsedAt: v.lastUsedAt,
    createdAt: v.createdAt,
  }
}

/** id や日付が重なっていないか（重なっていると、読み込むと片方が消えるため） */
function assertUnique<T>(list: T[], keyOf: (item: T) => unknown, label: string) {
  const seen = new Set<unknown>()
  list.forEach((item, i) => {
    const key = keyOf(item)
    if (seen.has(key)) broken(`${label}の${i + 1}件目（重複）`)
    seen.add(key)
  })
}

/**
 * 読み込んだファイルの文字をチェックして、データに直す。
 * 知らない項目は捨て、知っている項目だけを取り出す。
 */
export function parseBackup(text: string): ParseBackupResult {
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    return { ok: false, error: '体重メモの書き出しファイルではないため、読み込めません。' }
  }
  if (!isObj(json) || json.app !== BACKUP_APP) {
    return { ok: false, error: '体重メモの書き出しファイルではないため、読み込めません。' }
  }
  if (!isInt(json.version) || (json.version as number) > BACKUP_VERSION) {
    return {
      ok: false,
      error: '新しい版のアプリで書き出したファイルのため、読み込めません。アプリを最新にしてからお試しください。',
    }
  }
  const exportedAt = typeof json.exportedAt === 'string' ? new Date(json.exportedAt) : null
  if (!exportedAt || Number.isNaN(exportedAt.getTime()) || !isObj(json.data)) {
    return { ok: false, error: 'ファイルの中身が壊れているため、読み込めません。' }
  }

  try {
    const d = json.data
    const data: BackupData = {
      profile: readProfile(d.profile),
      weights: readList(d.weights, '体重の記録', readWeight),
      meals: readList(d.meals, '食事の記録', readMeal),
      favorites: readList(d.favorites, 'お気に入り', readFavorite),
      firstUsedAt: d.firstUsedAt === null || d.firstUsedAt === undefined ? null : isTimestamp(d.firstUsedAt) ? d.firstUsedAt : broken('使い始めた日'),
    }
    assertUnique(data.weights, (w) => w.date, '体重の記録')
    assertUnique(data.meals, (m) => m.id, '食事の記録')
    assertUnique(data.favorites, (f) => f.id, 'お気に入り')
    return { ok: true, data, exportedAt }
  } catch (error) {
    if (error instanceof BrokenError) {
      return { ok: false, error: `ファイルの中身が壊れているため、読み込めません（${error.message}）。` }
    }
    throw error
  }
}

// ---------- 書き出しのお知らせ ----------

export type ExportReminder =
  | { show: false }
  | { show: true; neverExported: boolean; days: number }

/**
 * ホームで書き出しを知らせるか。
 * 前回の書き出しから7日以上たったら知らせる。一度も書き出していなければ、使い始めた日から数える。
 */
export function exportReminder(
  lastExportAt: number | null,
  firstUsedAt: number | null,
  now: Date,
): ExportReminder {
  const since = lastExportAt ?? firstUsedAt
  if (since === null) return { show: false }
  const days = daysBetween(toDateKey(new Date(since)), toDateKey(now))
  if (days < EXPORT_REMIND_DAYS) return { show: false }
  return { show: true, neverExported: lastExportAt === null, days }
}
