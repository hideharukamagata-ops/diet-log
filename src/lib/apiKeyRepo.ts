import { apiKeyLast4 } from './apiKey'
import { db } from './db'

/**
 * Gemini API キーの保存先は、この端末の IndexedDB だけ。
 * ソースコード・書き出しファイル・git には入れない。
 */

/** 写真を解析するときに使う。登録していなければ null */
export async function getApiKey(): Promise<string | null> {
  const row = await db.settings.get('geminiApiKey')
  return typeof row?.value === 'string' && row.value !== '' ? row.value : null
}

/** 画面に出す情報（キーそのものは渡さず、末尾4文字だけ） */
export interface ApiKeyStatus {
  last4: string
}

export async function getApiKeyStatus(): Promise<ApiKeyStatus | null> {
  const key = await getApiKey()
  return key === null ? null : { last4: apiKeyLast4(key) }
}

/** key は validateApiKey で整えたものを渡す */
export async function saveApiKey(key: string) {
  await db.settings.put({ key: 'geminiApiKey', value: key })
}

export async function deleteApiKey() {
  await db.settings.delete('geminiApiKey')
}
