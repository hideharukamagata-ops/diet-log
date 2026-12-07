import type { EstimateError } from './gemini/client'
import type { Confidence, EstimatedItem } from './gemini/schema'
import { parseDecimal } from './number'
import { parseMealInput, type MealFormErrors } from './meal'

/** 保存する前に手で直せる、推定結果の1品 */
export interface EditableItem {
  /** 画面の中だけで使う番号 */
  key: string
  name: string
  amount: string
  /** 入力欄の文字のまま持つ */
  kcal: string
  kcalMin: number
  kcalMax: number
  confidence: Confidence
}

export const CONFIDENCE_LABELS: Record<Confidence, string> = {
  high: '高',
  medium: '中',
  low: '低',
}

export function toEditableItems(items: readonly EstimatedItem[]): EditableItem[] {
  return items.map((item, i) => ({
    key: `item-${i}`,
    name: item.name,
    amount: item.amount,
    kcal: String(item.kcal),
    kcalMin: item.kcalMin,
    kcalMax: item.kcalMax,
    confidence: item.confidence,
  }))
}

/** 記録する品名: 「ご飯（茶碗1杯）」の形。量が空なら名前だけ */
export function mealNameWithAmount(name: string, amount: string): string {
  const n = name.trim()
  const a = amount.trim()
  return a === '' ? n : `${n}（${a}）`
}

/** 合計 kcal（入力途中で数字になっていない欄は 0 として数える） */
export function sumEditableKcal(items: readonly EditableItem[]): number {
  return items.reduce((total, item) => {
    const v = parseDecimal(item.kcal)
    return total + (v === null || v < 0 ? 0 : Math.round(v))
  }, 0)
}

export type ItemErrors = Partial<Record<'name' | 'kcal', string>>

export type SaveCheck =
  | { ok: true; meals: { name: string; kcal: number }[] }
  | { ok: false; errors: Record<string, ItemErrors> }

/** 保存する前のチェック（普段の手入力と同じ決まり。品名は量とつなげて40文字まで） */
export function checkItemsForSave(items: readonly EditableItem[]): SaveCheck {
  const errors: Record<string, ItemErrors> = {}
  const meals: { name: string; kcal: number }[] = []
  for (const item of items) {
    const result = parseMealInput({ name: mealNameWithAmount(item.name, item.amount), kcal: item.kcal })
    // 料理名が空でも量があると「（茶碗1杯）」が品名になってしまうので、先に名前だけ確かめる
    const nameEmpty = item.name.trim() === ''
    if (result.ok && !nameEmpty) {
      meals.push(result.value)
    } else {
      const e: MealFormErrors = result.ok ? {} : result.errors
      errors[item.key] = {
        name: nameEmpty
          ? '料理名を入力してください'
          : e.name && '料理名と量を合わせて40文字以内にしてください',
        kcal: e.kcal,
      }
    }
  }
  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, meals }
}

export interface ErrorView {
  message: string
  /** もう一度試す価値があるか */
  canRetry: boolean
  /** 設定の API キーの画面へ案内するか */
  showSettings: boolean
}

/** エラーごとの文言（どのエラーでも、画面には「手入力で記録する」を出す） */
export function estimateErrorView(error: Exclude<EstimateError, 'cancelled'>): ErrorView {
  switch (error) {
    case 'rate_limit_daily':
      return { message: '今日の解析回数の上限に達しました。手入力で記録してください', canRetry: false, showSettings: false }
    case 'rate_limit_minute':
      return {
        message: '解析の回数が一時的に上限に達しました。少し時間をおいて、もう一度お試しください。',
        canRetry: true,
        showSettings: false,
      }
    case 'invalid_key':
      return {
        message: 'API キーが使えませんでした。キーが正しいか、キーの制限の設定を確かめてください。',
        canRetry: false,
        showSettings: true,
      }
    case 'network':
      return { message: 'うまく解析できませんでした。通信できなかったため、電波のよい所でもう一度お試しください。', canRetry: true, showSettings: false }
    case 'timeout':
      return { message: 'うまく解析できませんでした。時間がかかりすぎたため、もう一度お試しください。', canRetry: true, showSettings: false }
    case 'server':
    case 'bad_response':
      return { message: 'うまく解析できませんでした。もう一度お試しください。', canRetry: true, showSettings: false }
  }
}
