/**
 * ブラウザに「このアプリのデータは自動で消さないで」と頼む（navigator.storage.persist）。
 * 容量が足りないときなどに、ブラウザが IndexedDB を消してしまうのを防ぐため。
 * 認められなくてもアプリはそのまま使える（書き出しのお知らせで備える）。
 */

export type PersistResult = 'already' | 'granted' | 'denied' | 'unsupported'

/** テストで差し替えられるように、必要な部分だけの型にする */
export interface PersistableStorage {
  persisted?: () => Promise<boolean>
  persist?: () => Promise<boolean>
}

export async function requestPersistentStorage(
  storage: PersistableStorage | undefined,
): Promise<PersistResult> {
  if (!storage?.persist || !storage.persisted) return 'unsupported'
  try {
    if (await storage.persisted()) return 'already'
    return (await storage.persist()) ? 'granted' : 'denied'
  } catch {
    // 頼めなかっただけなので、アプリの動きは止めない
    return 'denied'
  }
}
