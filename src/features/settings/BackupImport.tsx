import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import {
  BACKUP_MAX_BYTES,
  countBackup,
  parseBackup,
  type BackupCounts,
  type BackupData,
} from '../../lib/backup'
import { replaceAllData } from '../../lib/dataRepo'
import { formatDateTime } from '../../lib/date'

export function CountsText({ counts }: { counts: BackupCounts }) {
  return (
    <>
      体重 <span className="number">{counts.weights}</span> 件・食事{' '}
      <span className="number">{counts.meals}</span> 件・お気に入り{' '}
      <span className="number">{counts.favorites}</span> 件
    </>
  )
}

interface Props {
  /** 今のデータの件数。初回設定のように、まだデータがないときは null */
  currentCounts: BackupCounts | null
  buttonLabel: string
  buttonClassName: string
  onDone: () => void
}

/**
 * 書き出したファイルを選んで読み込む（設定の「データの書き出し・読み込み」と、初回設定で使う）。
 * ファイルの中身を確かめてから、確認のダイアログを出して置き換える。
 */
export function BackupImport({ currentCounts, buttonLabel, buttonClassName, onDone }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState<{ data: BackupData; exportedAt: Date } | null>(null)

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    // 同じファイルをもう一度選んでも反応するように、選択を空に戻す
    event.target.value = ''
    if (!file) return
    setError(null)
    if (file.size > BACKUP_MAX_BYTES) {
      setError('体重メモの書き出しファイルではないため、読み込めません。')
      return
    }
    try {
      const result = parseBackup(await file.text())
      if (!result.ok) {
        setError(result.error)
        return
      }
      setPending({ data: result.data, exportedAt: result.exportedAt })
    } catch (e) {
      console.error(e)
      setError('ファイルを読めませんでした。もう一度お試しください。')
    }
  }

  return (
    <>
      <input
        ref={inputRef}
        id="backup-file"
        className="visually-hidden"
        type="file"
        accept=".json,application/json"
        tabIndex={-1}
        aria-hidden="true"
        onChange={handleFile}
      />
      {error && (
        <p className="field__error backup-error" role="alert">
          {error}
        </p>
      )}
      <button type="button" className={buttonClassName} onClick={() => inputRef.current?.click()}>
        {buttonLabel}
      </button>
      {pending && (
        <ImportConfirmDialog
          file={pending}
          currentCounts={currentCounts}
          onClose={() => setPending(null)}
          onDone={() => {
            setPending(null)
            onDone()
          }}
        />
      )}
    </>
  )
}

interface ConfirmProps {
  file: { data: BackupData; exportedAt: Date }
  currentCounts: BackupCounts | null
  onClose: () => void
  onDone: () => void
}

function ImportConfirmDialog({ file, currentCounts, onClose, onDone }: ConfirmProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
    // 誤って置き換えないように、最初は「やめる」を選んだ状態にする
    cancelRef.current?.focus()
  }, [])

  const handleImport = async () => {
    setSaving(true)
    setFailed(false)
    try {
      await replaceAllData(file.data)
      onDone()
    } catch (error) {
      console.error(error)
      setFailed(true)
      setSaving(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="sheet"
      aria-labelledby="import-confirm-title"
      onClose={onClose}
      onCancel={onClose}
    >
      <div className="sheet__body">
        <h2 className="sheet__title" id="import-confirm-title">
          {currentCounts ? 'このファイルで置き換えますか？' : 'このファイルを読み込みますか？'}
        </h2>
        <dl className="backup-facts">
          <div>
            <dt>ファイル</dt>
            <dd className="import-file">
              {formatDateTime(file.exportedAt)} に書き出したもの
              <br />
              <CountsText counts={countBackup(file.data)} />
            </dd>
          </div>
          {currentCounts && (
            <div>
              <dt>今のデータ</dt>
              <dd className="import-current">
                <CountsText counts={currentCounts} />
              </dd>
            </div>
          )}
        </dl>
        <p className="delete-confirm__text">
          {currentCounts
            ? '今のデータは消えて、ファイルの内容に置き換わります。元に戻せません。'
            : 'ファイルの記録と目標・プロフィールで始めます。'}
        </p>
        {failed && (
          <p className="field__error" role="alert">
            読み込めませんでした。今のデータはそのままです。もう一度お試しください。
          </p>
        )}
        <div className="button-stack sheet__buttons">
          <button
            type="button"
            className={currentCounts ? 'button button--caution' : 'button button--primary'}
            onClick={handleImport}
            disabled={saving}
          >
            {saving ? '読み込んでいます…' : '読み込む'}
          </button>
          <button
            type="button"
            className="button button--secondary"
            onClick={onClose}
            disabled={saving}
            ref={cancelRef}
          >
            やめる
          </button>
        </div>
      </div>
    </dialog>
  )
}
