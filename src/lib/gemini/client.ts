import { GEMINI_MODEL, MEAL_ESTIMATE_PROMPT } from './prompts'
import { parseMealEstimate, RESPONSE_SCHEMA, type MealEstimate } from './schema'

/**
 * Gemini API（generateContent）を呼んで、写真から料理と kcal を推定する。
 * ライブラリは使わず fetch で直接呼ぶ。キーは URL ではなくヘッダー（x-goog-api-key）に入れる。
 *
 * 注意: キーに「ウェブサイト」の制限をかけた場合、ブラウザが送る Referer（サイトの先頭）で判定される。
 * fetch の referrerPolicy を 'no-referrer' にすると、制限をかけたキーが使えなくなるので変えないこと。
 */

export const GEMINI_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models'
export const GEMINI_TIMEOUT_MS = 30_000

export type EstimateError =
  /** 1日の回数の上限（429） */
  | 'rate_limit_daily'
  /** 1分あたりなど、一時的な回数の上限（429） */
  | 'rate_limit_minute'
  /** キーが違う・無効・制限で使えない（400 の API キーのエラー、401、403） */
  | 'invalid_key'
  /** 通信できなかった */
  | 'network'
  /** 時間切れ */
  | 'timeout'
  /** Google 側のエラー（5xx など） */
  | 'server'
  /** 返ってきた内容の形が違う・安全のため止められた・リクエストが受け付けられなかった */
  | 'bad_response'
  /** 自分でキャンセルした */
  | 'cancelled'

export type EstimateOutcome =
  | { ok: true; estimate: MealEstimate }
  | { ok: false; error: EstimateError; detail?: string }

/** 送る内容（テストで確かめられるように分けておく） */
export function buildEstimateRequest(apiKey: string, imageBase64: string) {
  const url = `${GEMINI_ENDPOINT}/${GEMINI_MODEL}:generateContent`
  const body = {
    contents: [
      {
        parts: [
          { inlineData: { mimeType: 'image/jpeg', data: imageBase64 } },
          { text: MEAL_ESTIMATE_PROMPT },
        ],
      },
    ],
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: RESPONSE_SCHEMA,
    },
  }
  const init: RequestInit = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify(body),
  }
  return { url, init }
}

/** HTTP のエラーを、画面で出し分ける種類に分ける */
export function classifyHttpError(status: number, bodyText: string): EstimateError {
  if (status === 429) {
    // エラーの詳細から「1分あたり」とわかるときだけ一時的な上限にする。わからなければ1日の上限として扱う
    return /per.?minute|per.?second|rate_limit_exceeded/i.test(bodyText)
      ? 'rate_limit_minute'
      : 'rate_limit_daily'
  }
  if (status === 401 || status === 403) return 'invalid_key'
  if (status === 400) return /api.?key/i.test(bodyText) ? 'invalid_key' : 'bad_response'
  return 'server'
}

/** 返ってきた JSON から、モデルが書いた文字を取り出す（考えた過程の部分は除く） */
function extractText(response: unknown): string | null {
  const candidates = (response as { candidates?: unknown })?.candidates
  if (!Array.isArray(candidates) || candidates.length === 0) return null
  const parts = (candidates[0] as { content?: { parts?: unknown } })?.content?.parts
  if (!Array.isArray(parts)) return null
  const text = parts
    .filter((p): p is { text: string } => typeof p?.text === 'string' && p?.thought !== true)
    .map((p) => p.text)
    .join('')
  return text === '' ? null : text
}

interface EstimateOptions {
  apiKey: string
  /** 縮小した JPEG の base64（data: の前置きなし） */
  imageBase64: string
  /** キャンセル用 */
  signal?: AbortSignal
  fetchImpl?: typeof fetch
  timeoutMs?: number
}

export async function estimateMealFromPhoto({
  apiKey,
  imageBase64,
  signal,
  fetchImpl = fetch,
  timeoutMs = GEMINI_TIMEOUT_MS,
}: EstimateOptions): Promise<EstimateOutcome> {
  const { url, init } = buildEstimateRequest(apiKey, imageBase64)
  const controller = new AbortController()
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)
  const onCancel = () => controller.abort()
  if (signal?.aborted) controller.abort()
  signal?.addEventListener('abort', onCancel)

  try {
    const response = await fetchImpl(url, { ...init, signal: controller.signal })
    const bodyText = await response.text()
    if (!response.ok) {
      return { ok: false, error: classifyHttpError(response.status, bodyText), detail: `HTTP ${response.status}` }
    }
    let json: unknown
    try {
      json = JSON.parse(bodyText)
    } catch {
      return { ok: false, error: 'bad_response', detail: '応答が JSON ではありません' }
    }
    const text = extractText(json)
    if (text === null) return { ok: false, error: 'bad_response', detail: '応答に文字がありません' }
    const parsed = parseMealEstimate(text)
    if (!parsed.ok) return { ok: false, error: 'bad_response', detail: parsed.reason }
    return { ok: true, estimate: parsed.estimate }
  } catch (error) {
    if (timedOut) return { ok: false, error: 'timeout' }
    if (signal?.aborted) return { ok: false, error: 'cancelled' }
    return { ok: false, error: 'network', detail: error instanceof Error ? error.message : undefined }
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', onCancel)
  }
}
