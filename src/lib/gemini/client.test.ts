import { describe, expect, it, vi } from 'vitest'
import { buildEstimateRequest, classifyHttpError, estimateMealFromPhoto } from './client'
import { GEMINI_MODEL, MEAL_ESTIMATE_PROMPT } from './prompts'
import { RESPONSE_SCHEMA } from './schema'

// テスト用の作り物のキー（本物の形にはしない）
const KEY = 'test-key_0123456789abcdefghijklmnopWXYZ'
const IMAGE = 'AAAA'

const okBody = (estimate: unknown) =>
  JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(estimate) }] }, finishReason: 'STOP' }] })
const goodEstimate = {
  status: 'ok',
  items: [{ name: 'ご飯', amount: '茶碗1杯', kcal: 250, kcalMin: 200, kcalMax: 300, confidence: 'high' }],
}
/** 偽物の fetch（API には本当には送らない） */
const fakeFetch = (status: number, body: string) =>
  vi.fn(async () => new Response(body, { status, headers: { 'Content-Type': 'application/json' } }))

describe('buildEstimateRequest', () => {
  const { url, init } = buildEstimateRequest(KEY, IMAGE)
  const body = JSON.parse(init.body as string)

  it('決めたモデルの generateContent に送る', () => {
    expect(url).toBe(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`)
    expect(init.method).toBe('POST')
  })

  it('キーは URL ではなくヘッダーに入れる', () => {
    expect(url).not.toContain(KEY)
    expect((init.headers as Record<string, string>)['x-goog-api-key']).toBe(KEY)
  })

  it('写真は JPEG として、プロンプトと一緒に送る', () => {
    expect(body.contents[0].parts).toEqual([
      { inlineData: { mimeType: 'image/jpeg', data: IMAGE } },
      { text: MEAL_ESTIMATE_PROMPT },
    ])
  })

  it('JSON で返させ、形（スキーマ）を付ける', () => {
    expect(body.generationConfig).toEqual({ responseMimeType: 'application/json', responseSchema: RESPONSE_SCHEMA })
  })

  it('プロンプトに必要な条件が入っている', () => {
    for (const word of ['1人前', '箸', '油', 'no_food', 'kcalMin', 'confidence']) {
      expect(MEAL_ESTIMATE_PROMPT).toContain(word)
    }
  })
})

describe('classifyHttpError', () => {
  it('429 は、1分あたりとわかるときだけ一時的な上限', () => {
    const perMinute = JSON.stringify({
      error: {
        code: 429,
        status: 'RESOURCE_EXHAUSTED',
        details: [{ violations: [{ quotaId: 'GenerateRequestsPerMinutePerProjectPerModel-FreeTier' }] }],
      },
    })
    expect(classifyHttpError(429, perMinute)).toBe('rate_limit_minute')
    expect(classifyHttpError(429, '{"error":{"code":"rate_limit_exceeded"}}')).toBe('rate_limit_minute')
    const perDay = '{"error":{"details":[{"violations":[{"quotaId":"GenerateRequestsPerDayPerProjectPerModel-FreeTier"}]}]}}'
    expect(classifyHttpError(429, perDay)).toBe('rate_limit_daily')
    expect(classifyHttpError(429, '')).toBe('rate_limit_daily')
  })

  it('キーのエラー（401・403、400 の「API key not valid」）', () => {
    expect(classifyHttpError(401, '')).toBe('invalid_key')
    expect(classifyHttpError(403, 'Requests from referer are blocked.')).toBe('invalid_key')
    expect(classifyHttpError(400, '{"error":{"message":"API key not valid. Please pass a valid API key."}}')).toBe('invalid_key')
  })

  it('ほかの 400 は受け付けられなかったもの、5xx は Google 側のエラー', () => {
    expect(classifyHttpError(400, '{"error":{"message":"Invalid JSON payload"}}')).toBe('bad_response')
    expect(classifyHttpError(500, '')).toBe('server')
    expect(classifyHttpError(503, '')).toBe('server')
  })
})

describe('estimateMealFromPhoto', () => {
  it('うまくいけば推定結果を返す', async () => {
    const fetchImpl = fakeFetch(200, okBody(goodEstimate))
    const r = await estimateMealFromPhoto({ apiKey: KEY, imageBase64: IMAGE, fetchImpl })
    expect(r).toEqual({ ok: true, estimate: { status: 'ok', items: goodEstimate.items } })
    expect(fetchImpl).toHaveBeenCalledTimes(1)
  })

  it('食べ物がなければ no_food', async () => {
    const r = await estimateMealFromPhoto({ apiKey: KEY, imageBase64: IMAGE, fetchImpl: fakeFetch(200, okBody({ status: 'no_food', items: [] })) })
    expect(r).toEqual({ ok: true, estimate: { status: 'no_food' } })
  })

  it('考えた過程の部分は読まない', async () => {
    const body = JSON.stringify({
      candidates: [{ content: { parts: [{ text: '考え中…', thought: true }, { text: JSON.stringify(goodEstimate) }] } }],
    })
    const r = await estimateMealFromPhoto({ apiKey: KEY, imageBase64: IMAGE, fetchImpl: fakeFetch(200, body) })
    expect(r.ok).toBe(true)
  })

  it('形の違う JSON・壊れた応答・候補なし（安全のため止められた）はエラー', async () => {
    const cases = [
      okBody({ status: 'ok', items: [{ name: 'ご飯' }] }),
      okBody('ただの文字'),
      '<html>',
      JSON.stringify({ promptFeedback: { blockReason: 'SAFETY' } }),
    ]
    for (const body of cases) {
      const r = await estimateMealFromPhoto({ apiKey: KEY, imageBase64: IMAGE, fetchImpl: fakeFetch(200, body) })
      expect(r.ok).toBe(false)
      if (!r.ok) expect(r.error).toBe('bad_response')
    }
  })

  it('HTTP のエラーは種類に分ける', async () => {
    const r429 = await estimateMealFromPhoto({ apiKey: KEY, imageBase64: IMAGE, fetchImpl: fakeFetch(429, '{}') })
    expect(r429).toMatchObject({ ok: false, error: 'rate_limit_daily' })
    const r403 = await estimateMealFromPhoto({ apiKey: KEY, imageBase64: IMAGE, fetchImpl: fakeFetch(403, '{}') })
    expect(r403).toMatchObject({ ok: false, error: 'invalid_key' })
    const r503 = await estimateMealFromPhoto({ apiKey: KEY, imageBase64: IMAGE, fetchImpl: fakeFetch(503, '{}') })
    expect(r503).toMatchObject({ ok: false, error: 'server' })
  })

  it('通信できなければ network', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError('Load failed')
    })
    const r = await estimateMealFromPhoto({ apiKey: KEY, imageBase64: IMAGE, fetchImpl })
    expect(r).toMatchObject({ ok: false, error: 'network' })
  })

  /** 止められるまで待つ fetch */
  const hangingFetch = vi.fn(
    (_url: RequestInfo | URL, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))
      }),
  )

  it('時間切れなら timeout', async () => {
    const r = await estimateMealFromPhoto({ apiKey: KEY, imageBase64: IMAGE, fetchImpl: hangingFetch, timeoutMs: 20 })
    expect(r).toMatchObject({ ok: false, error: 'timeout' })
  })

  it('キャンセルしたら cancelled', async () => {
    const controller = new AbortController()
    const promise = estimateMealFromPhoto({ apiKey: KEY, imageBase64: IMAGE, fetchImpl: hangingFetch, signal: controller.signal })
    controller.abort()
    expect(await promise).toMatchObject({ ok: false, error: 'cancelled' })
  })
})
