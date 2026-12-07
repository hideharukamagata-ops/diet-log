/**
 * Gemini に返させる JSON の形と、返ってきた JSON の確認。
 * API にも形（responseSchema）を渡すが、それでも違う形が返ることがあるので、アプリ側でも必ず確かめる。
 */

export type Confidence = 'high' | 'medium' | 'low'

export interface EstimatedItem {
  name: string
  /** 「茶碗1杯」「4個」など。わからなければ空 */
  amount: string
  kcal: number
  kcalMin: number
  kcalMax: number
  confidence: Confidence
}

export type MealEstimate = { status: 'ok'; items: EstimatedItem[] } | { status: 'no_food' }

export const ESTIMATE_LIMITS = {
  maxItems: 20,
  nameMaxLength: 40,
  amountMaxLength: 30,
  kcal: { min: 0, max: 5000 },
} as const

const CONFIDENCES: readonly Confidence[] = ['high', 'medium', 'low']

/**
 * generateContent の generationConfig.responseSchema に渡す形（型名は大文字で書く決まり）。
 * 書き方に確信の持てない項目（数値の範囲など）は入れず、範囲は parseMealEstimate で確かめる。
 */
export const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    status: { type: 'STRING', enum: ['ok', 'no_food'] },
    items: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          name: { type: 'STRING' },
          amount: { type: 'STRING' },
          kcal: { type: 'INTEGER' },
          kcalMin: { type: 'INTEGER' },
          kcalMax: { type: 'INTEGER' },
          confidence: { type: 'STRING', enum: [...CONFIDENCES] },
        },
        required: ['name', 'amount', 'kcal', 'kcalMin', 'kcalMax', 'confidence'],
      },
    },
  },
  required: ['status', 'items'],
} as const

export type ParseResult = { ok: true; estimate: MealEstimate } | { ok: false; reason: string }

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

const isKcal = (v: unknown): v is number =>
  typeof v === 'number' &&
  Number.isInteger(v) &&
  v >= ESTIMATE_LIMITS.kcal.min &&
  v <= ESTIMATE_LIMITS.kcal.max

/** 念のため ```json … ``` で囲まれていても読めるようにする */
function stripCodeFence(text: string): string {
  const m = text.trim().match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i)
  return m ? m[1] : text.trim()
}

function parseItem(raw: unknown, index: number): EstimatedItem | string {
  const where = `${index + 1}品目`
  if (!isRecord(raw)) return `${where}が料理の形ではありません`
  const { name, amount, kcal, kcalMin, kcalMax, confidence } = raw
  if (typeof name !== 'string' || name.trim() === '') return `${where}の料理名がありません`
  if (name.trim().length > ESTIMATE_LIMITS.nameMaxLength) return `${where}の料理名が長すぎます`
  if (typeof amount !== 'string') return `${where}の量が文字ではありません`
  if (amount.trim().length > ESTIMATE_LIMITS.amountMaxLength) return `${where}の量が長すぎます`
  if (!isKcal(kcal) || !isKcal(kcalMin) || !isKcal(kcalMax))
    return `${where}の kcal が 0〜5000 の整数ではありません`
  if (!(kcalMin <= kcal && kcal <= kcalMax)) return `${where}の kcal が幅の中に入っていません`
  if (typeof confidence !== 'string' || !CONFIDENCES.includes(confidence as Confidence))
    return `${where}の確信度が high・medium・low 以外です`
  return {
    name: name.trim(),
    amount: amount.trim(),
    kcal,
    kcalMin,
    kcalMax,
    confidence: confidence as Confidence,
  }
}

/** Gemini が返した文字（JSON）を確かめて、推定結果にする。形が違えばエラー */
export function parseMealEstimate(text: string): ParseResult {
  let json: unknown
  try {
    json = JSON.parse(stripCodeFence(text))
  } catch {
    return { ok: false, reason: 'JSON として読めません' }
  }
  if (!isRecord(json)) return { ok: false, reason: '全体がオブジェクトではありません' }
  const { status, items } = json
  if (status === 'no_food') return { ok: true, estimate: { status: 'no_food' } }
  if (status !== 'ok') return { ok: false, reason: 'status が ok・no_food 以外です' }
  if (!Array.isArray(items)) return { ok: false, reason: 'items が配列ではありません' }
  if (items.length > ESTIMATE_LIMITS.maxItems) return { ok: false, reason: '料理の数が多すぎます' }
  // 「ok」なのに料理がひとつもないときは、食べ物が見つからなかったものとして扱う
  if (items.length === 0) return { ok: true, estimate: { status: 'no_food' } }

  const parsed: EstimatedItem[] = []
  for (const [i, raw] of items.entries()) {
    const item = parseItem(raw, i)
    if (typeof item === 'string') return { ok: false, reason: item }
    parsed.push(item)
  }
  return { ok: true, estimate: { status: 'ok', items: parsed } }
}
