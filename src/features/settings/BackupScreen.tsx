import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Toast } from '../../components/Toast'
import { useToast } from '../../components/useToast'
import {
  BACKUP_MAX_BYTES,
  backupFileName,
  buildBackup,
  countBackup,
  parseBackup,
  type BackupCounts,
  type BackupData,
} from '../../lib/backup'
import {
  getExportStatus,
  markExported,
  readBackupData,
  replaceAllData,
} from '../../lib/dataRepo'
import { formatMonthDay, toDateKey, todayKey } from '../../lib/date'
import { saveFile } from '../../lib/saveFile'
import { useLiveQuery } from '../../lib/useLiveQuery'

interface Props {
  onBack: () => void
}

/** 「12月7日（月） 21:30」の形 */
function formatDateTime(date: Date): string {
  const time = `${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`
  return `${formatMonthDay(toDateKey(date), todayKey())} ${time}`
}

function CountsText({ counts }: { counts: BackupCounts }) {
  return (
    <>
      体重 <span className="number">{counts.weights}</span> 件・食事{' '}
      <span className="number">{counts.meals}</span> 件・お気に入り{' '}
      <span className="number">{counts.favorites}</span> 件
    </>
  )
}

/** 設定 > データの書き出し・読み込み */
export function BackupScreen({ onBack }: Props) {
  // 共有シートはボタンを押した直後でないと開けないため、データは先に読んでおく
  const current = useLiveQuery(
    async () => ({ data: await readBackupData(), status: await getExportStatus() }),
    [],
  )
  const inputRef = useRef<HTMLInputElement>(null)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState(false)
  const [importError, setImportError] = useState<string | null>(null)
  const [pending, setPending] = useState<{ data: BackupData; exportedAt: Date } | null>(null)
  const toast = useToast()

  const ready = current.status === 'ready' ? current.value : null
  const data = ready?.data ?? null
  const lastExportAt = ready?.status.lastExportAt ?? null

  const handleExport = async () => {
    if (!data) return
    const now = new Date()
    const file = new File([JSON.stringify(buildBackup(data, now), null, 2)], backupFileName(now), {
      type: 'application/json',
    })
    setExporting(true)
    setExportError(false)
    try {
      const result = await saveFile(file)
      if (result !== 'cancelled') {
        await markExported(now)
        toast.show('データを書き出しました')
      }
    } catch (error) {
      console.error(error)
      setExportError(true)
    } finally {
      setExporting(false)
    }
  }

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    // 同じファイルをもう一度選んでも反応するように、選択を空に戻す
    event.target.value = ''
    if (!file) return
    setImportError(null)
    if (file.size > BACKUP_MAX_BYTES) {
      setImportError('体重メモの書き出しファイルではないため、読み込めません。')
      return
    }
    try {
      const result = parseBackup(await file.text())
      if (!result.ok) {
        setImportError(result.error)
        return
      }
      setPending({ data: result.data, exportedAt: result.exportedAt })
    } catch (error) {
      console.error(error)
      setImportError('ファイルを読めませんでした。もう一度お試しください。')
    }
  }

  return (
    <section className="screen">
      <button type="button" className="back-button" onClick={onBack}>
        ‹ 設定
      </button>
      <h1 className="screen__title">データの書き出し・読み込み</h1>
      <p className="screen__lead">
        記録はこの端末の中だけに保存されています。機種変更や故障に備えて、ときどき書き出して「ファイル」アプリなどに保存しておくと安心です。
      </p>

      <section className="card backup-card" aria-labelledby="backup-export-title">
        <h2 className="card__title" id="backup-export-title">
          書き出す
        </h2>
        <dl className="backup-facts">
          <div>
            <dt>前回の書き出し</dt>
            <dd className="backup-last">
              {lastExportAt === null ? 'まだ書き出していません' : formatDateTime(new Date(lastExportAt))}
            </dd>
          </div>
          <div>
            <dt>書き出す内容</dt>
            <dd>
              {data ? <CountsText counts={countBackup(data)} /> : '—'}
              、目標・プロフィール
            </dd>
          </div>
        </dl>
        <p className="backup-note">API キーは書き出しません。</p>
        {exportError && (
          <p className="field__error" role="alert">
            書き出せませんでした。もう一度お試しください。
          </p>
        )}
        <button
          type="button"
          className="button button--primary backup-card__button"
          onClick={handleExport}
          disabled={!data || exporting}
        >
          書き出す
        </button>
      </section>

      <section className="card backup-card" aria-labelledby="backup-import-title">
        <h2 className="card__title" id="backup-import-title">
          読み込む
        </h2>
        <p className="backup-note">
          書き出したファイルを読み込んで、データを戻します。今のデータは、ファイルの内容にすべて置き換わります。
        </p>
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
        {importError && (
          <p className="field__error backup-error" role="alert">
            {importError}
          </p>
        )}
        <button
          type="button"
          className="button button--secondary backup-card__button"
          onClick={() => inputRef.current?.click()}
        >
          ファイルを選ぶ
        </button>
      </section>

      {pending && (
        <ImportConfirmDialog
          file={pending}
          currentCounts={data ? countBackup(data) : null}
          onClose={() => setPending(null)}
          onDone={() => {
            setPending(null)
            toast.show('データを読み込みました')
          }}
        />
      )}
      <Toast toast={toast.toast} onHide={toast.hide} />
    </section>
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
          このファイルで置き換えますか？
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
        <p className="delete-confirm__text">今のデータは消えて、ファイルの内容に置き換わります。元に戻せません。</p>
        {failed && (
          <p className="field__error" role="alert">
            読み込めませんでした。今のデータはそのままです。もう一度お試しください。
          </p>
        )}
        <div className="button-stack sheet__buttons">
          <button
            type="button"
            className="button button--caution"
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
