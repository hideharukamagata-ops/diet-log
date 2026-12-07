/**
 * Gemini API キーの入力の整形とチェック、画面に出す末尾4文字。
 * キーの形式は Google が変えることがあるため、チェックは「明らかにおかしい」ものだけにする。
 * 本当に使えるキーかどうかは、写真を解析するとき（API を呼んだとき）にわかる。
 */

export const API_KEY_LIMITS = {
  minLength: 30,
  maxLength: 200,
  /** 画面に出すのは末尾のこの文字数だけ */
  visibleChars: 4,
} as const

export type ApiKeyResult = { ok: true; key: string } | { ok: false; error: string }

/** コピーしたときに混ざりやすい空白・改行（全角の空白も）を取り除く */
export function normalizeApiKey(input: string): string {
  return input.replace(/[\s　]/g, '')
}

export function validateApiKey(input: string): ApiKeyResult {
  const key = normalizeApiKey(input)
  if (key === '') return { ok: false, error: 'API キーを入力してください。' }
  // 半角の英数字と記号だけ（日本語などが混ざっていたら、コピーした範囲がずれている）
  if (!/^[\x21-\x7e]+$/.test(key)) {
    return {
      ok: false,
      error: 'API キーに使えない文字が入っています。コピーした内容を確かめてください。',
    }
  }
  if (key.length < API_KEY_LIMITS.minLength) {
    return {
      ok: false,
      error: 'API キーが短すぎます。最後までコピーできているか確かめてください。',
    }
  }
  if (key.length > API_KEY_LIMITS.maxLength) {
    return {
      ok: false,
      error: 'API キーが長すぎます。ほかの文字までコピーしていないか確かめてください。',
    }
  }
  return { ok: true, key }
}

/**
 * キーを使えるサイトの制限（Google Cloud の「ウェブサイト」の制限）に登録するアドレス。
 * ブラウザが Google に送るのはサイトの先頭（https://〜.github.io/）だけなので、
 * /diet-log/ まで含めると一致せずに使えなくなる。サイト全体（/*）を登録する。
 */
export function apiKeyWebsitePattern(origin: string): string {
  return `${origin}/*`
}

/** 画面に出してよい末尾4文字 */
export function apiKeyLast4(key: string): string {
  return key.slice(-API_KEY_LIMITS.visibleChars)
}
