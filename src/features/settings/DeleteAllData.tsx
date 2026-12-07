import { useEffect, useRef, useState } from 'react'
import { countAllData, deleteAllData } from '../../lib/dataRepo'
import { useLiveQuery } from '../../lib/useLiveQuery'

interface Props {
  onBack: () => void
  onOpenBackup: () => void
}

/**
 * 設定 > すべてのデータを削除。
 * 1回目: このページのボタン、2回目: 確認のダイアログ。削除すると初回設定に戻る。
 */
export function DeleteAllData({ onBack, onOpenBackup }: Props) {
  const counts = useLiveQuery(countAllData, [])
  const [confirming, setConfirming] = useState(false)
  const c = counts.status === 'ready' ? counts.value : null

  return (
    <section className="screen">
      <button type="button" className="back-button" onClick={onBack}>
        ‹ 設定
      </button>
      <h1 className="screen__title">すべてのデータを削除</h1>
      <p className="screen__lead">
        この端末に保存した次のデータをすべて削除し、はじめの設定に戻ります。削除したデータは元に戻せません。
      </p>
      <ul className="delete-list">
        <li>
          体重の記録<span className="delete-list__count">{c && <><span className="number">{c.weights}</span> 件</>}</span>
        </li>
        <li>
          食事の記録<span className="delete-list__count">{c && <><span className="number">{c.meals}</span> 件</>}</span>
        </li>
        <li>
          お気に入り<span className="delete-list__count">{c && <><span className="number">{c.favorites}</span> 件</>}</span>
        </li>
        <li>目標・プロフィール</li>
        <li>アプリの設定（写真解析の API キーを含む）</li>
      </ul>
      <p className="delete-all__backup">
        先にデータを書き出しておくと、あとで読み込んで戻せます。
        <button type="button" className="button button--text delete-all__backup-button" onClick={onOpenBackup}>
          データを書き出す
        </button>
      </p>
      <button
        type="button"
        className="button button--caution-outline delete-all__button"
        onClick={() => setConfirming(true)}
      >
        すべてのデータを削除する
      </button>

      {confirming && c && <ConfirmDialog counts={c} onClose={() => setConfirming(false)} />}
    </section>
  )
}

interface ConfirmProps {
  counts: { weights: number; meals: number; favorites: number }
  onClose: () => void
}

function ConfirmDialog({ counts, onClose }: ConfirmProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)
  const [deleting, setDeleting] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
    // 誤って削除しないように、最初は「やめる」を選んだ状態にする
    cancelRef.current?.focus()
  }, [])

  const handleDelete = async () => {
    setDeleting(true)
    setFailed(false)
    try {
      await deleteAllData()
      // プロフィールがなくなると App が初回設定の画面に切り替える
    } catch (error) {
      console.error(error)
      setFailed(true)
      setDeleting(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="sheet"
      aria-labelledby="delete-confirm-title"
      aria-describedby="delete-confirm-text"
      onClose={onClose}
      onCancel={onClose}
    >
      <div className="sheet__body">
        <h2 className="sheet__title" id="delete-confirm-title">
          本当に削除しますか？
        </h2>
        <p className="delete-confirm__text" id="delete-confirm-text">
          体重 <span className="number">{counts.weights}</span> 件、食事{' '}
          <span className="number">{counts.meals}</span> 件、お気に入り{' '}
          <span className="number">{counts.favorites}</span> 件と、目標・設定をすべて削除します。元に戻せません。
        </p>
        {failed && (
          <p className="field__error" role="alert">
            削除できませんでした。もう一度お試しください。
          </p>
        )}
        <div className="button-stack sheet__buttons">
          <button
            type="button"
            className="button button--caution"
            onClick={handleDelete}
            disabled={deleting}
          >
            {deleting ? '削除しています…' : '削除する'}
          </button>
          <button
            type="button"
            className="button button--secondary"
            onClick={onClose}
            disabled={deleting}
            ref={cancelRef}
          >
            やめる
          </button>
        </div>
      </div>
    </dialog>
  )
}
