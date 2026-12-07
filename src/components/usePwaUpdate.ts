import { useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'

export interface PwaUpdate {
  /** 新しい版が届いていて、更新を待っている */
  needRefresh: boolean
  updating: boolean
  update: () => void
}

/**
 * オフラインで動かすための仕組み（Service Worker）を登録し、新しい版が届いたかを知らせる。
 * 入力の途中で画面が勝手に読み込み直されないように、更新は update() を呼んだとき（「更新する」を押したとき）だけ行う。
 * App の先頭で1回だけ使う。
 */
export function usePwaUpdate(): PwaUpdate {
  const [updating, setUpdating] = useState(false)
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    immediate: true,
    onRegisteredSW(_url, registration) {
      if (!registration) return
      // ホーム画面のアプリは閉じずに使い続けることが多いので、画面に戻ってきたときにも新しい版を確かめる
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && navigator.onLine) {
          registration.update().catch(() => {
            // 確かめられなかっただけなので、次の機会にまた確かめる
          })
        }
      })
    },
    onRegisterError(error) {
      console.error(error)
    },
  })

  return {
    needRefresh,
    updating,
    update: () => {
      setUpdating(true)
      void updateServiceWorker(true)
    },
  }
}
