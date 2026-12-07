import type { PwaUpdate } from './usePwaUpdate'

/** 新しい版が届いたときに、画面の一番上に出すお知らせ */
export function UpdateBanner({ pwa }: { pwa: PwaUpdate }) {
  if (!pwa.needRefresh) return null
  return (
    <section className="update-banner" role="status" aria-label="アプリの更新">
      <p className="update-banner__text">新しい版のアプリがあります。</p>
      <button
        type="button"
        className="button button--primary update-banner__button"
        disabled={pwa.updating}
        onClick={pwa.update}
      >
        {pwa.updating ? '更新しています…' : '更新する'}
      </button>
    </section>
  )
}
