import { useState } from 'react'
import { Toast } from '../../components/Toast'
import { useToast } from '../../components/useToast'
import { backupFileName, buildBackup, countBackup } from '../../lib/backup'
import { getExportStatus, markExported, readBackupData } from '../../lib/dataRepo'
import { formatDateTime } from '../../lib/date'
import { saveFile } from '../../lib/saveFile'
import { useLiveQuery } from '../../lib/useLiveQuery'
import { BackupImport, CountsText } from './BackupImport'

interface Props {
  onBack: () => void
}

/** 設定 > データの書き出し・読み込み */
export function BackupScreen({ onBack }: Props) {
  // 共有シートはボタンを押した直後でないと開けないため、データは先に読んでおく
  const current = useLiveQuery(
    async () => ({ data: await readBackupData(), status: await getExportStatus() }),
    [],
  )
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState(false)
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
        <BackupImport
          currentCounts={data ? countBackup(data) : null}
          buttonLabel="ファイルを選ぶ"
          buttonClassName="button button--secondary backup-card__button"
          onDone={() => toast.show('データを読み込みました')}
        />
      </section>

      <Toast toast={toast.toast} onHide={toast.hide} />
    </section>
  )
}
