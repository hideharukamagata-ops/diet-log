import { describe, expect, it } from 'vitest'
import {
  API_KEY_LIMITS,
  apiKeyLast4,
  apiKeyWebsitePattern,
  normalizeApiKey,
  validateApiKey,
} from './apiKey'

// テスト用の作り物のキー（本物のキーの形にはしない）
const FAKE_KEY = 'test-key_0123456789abcdefghijklmnopWXYZ'

describe('normalizeApiKey', () => {
  it('前後と途中の空白・改行・全角空白を取り除く', () => {
    expect(normalizeApiKey(`  ${FAKE_KEY}\n`)).toBe(FAKE_KEY)
    expect(normalizeApiKey(`test-key　_0123\t456`)).toBe('test-key_0123456')
  })
})

describe('validateApiKey', () => {
  it('ふつうのキーは通り、整えた値を返す', () => {
    expect(validateApiKey(` ${FAKE_KEY} \n`)).toEqual({ ok: true, key: FAKE_KEY })
  })

  it('空のときは入力をうながす', () => {
    const result = validateApiKey('  \n ')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toBe('API キーを入力してください。')
  })

  it('日本語や全角の文字が混ざっていたら通さない', () => {
    for (const input of [`${FAKE_KEY}です`, `${FAKE_KEY}Ａ`]) {
      const result = validateApiKey(input)
      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.error).toContain('使えない文字')
    }
  })

  it('短すぎるキーは通さない（境界: 30文字はOK、29文字はNG）', () => {
    expect(validateApiKey('a'.repeat(API_KEY_LIMITS.minLength)).ok).toBe(true)
    const result = validateApiKey('a'.repeat(API_KEY_LIMITS.minLength - 1))
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toContain('短すぎます')
  })

  it('長すぎるキーは通さない（境界: 200文字はOK、201文字はNG）', () => {
    expect(validateApiKey('a'.repeat(API_KEY_LIMITS.maxLength)).ok).toBe(true)
    const result = validateApiKey('a'.repeat(API_KEY_LIMITS.maxLength + 1))
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toContain('長すぎます')
  })
})

describe('apiKeyWebsitePattern', () => {
  it('サイト全体（/*）を登録するアドレスにする（/diet-log/ は含めない）', () => {
    expect(apiKeyWebsitePattern('https://example.github.io')).toBe('https://example.github.io/*')
  })
})

describe('apiKeyLast4', () => {
  it('末尾の4文字だけを返す', () => {
    expect(apiKeyLast4(FAKE_KEY)).toBe('WXYZ')
  })
})
