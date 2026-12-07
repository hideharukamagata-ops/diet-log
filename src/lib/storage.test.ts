import { describe, expect, it, vi } from 'vitest'
import { requestPersistentStorage } from './storage'

describe('requestPersistentStorage', () => {
  it('ブラウザが対応していなければ unsupported', async () => {
    expect(await requestPersistentStorage(undefined)).toBe('unsupported')
    expect(await requestPersistentStorage({})).toBe('unsupported')
  })

  it('すでに認められていれば、もう一度は頼まない', async () => {
    const persist = vi.fn(async () => true)
    const result = await requestPersistentStorage({ persisted: async () => true, persist })
    expect(result).toBe('already')
    expect(persist).not.toHaveBeenCalled()
  })

  it('まだなら頼んで、結果を返す', async () => {
    expect(await requestPersistentStorage({ persisted: async () => false, persist: async () => true })).toBe('granted')
    expect(await requestPersistentStorage({ persisted: async () => false, persist: async () => false })).toBe('denied')
  })

  it('エラーになってもアプリを止めない', async () => {
    const result = await requestPersistentStorage({
      persisted: async () => false,
      persist: async () => {
        throw new Error('NotAllowed')
      },
    })
    expect(result).toBe('denied')
  })
})
