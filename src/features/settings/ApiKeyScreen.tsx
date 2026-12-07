import { useEffect, useRef, useState } from 'react'
import { describedBy } from '../../components/describedBy'
import { Field } from '../../components/Field'
import { Toast } from '../../components/Toast'
import { useToast } from '../../components/useToast'
import { validateApiKey } from '../../lib/apiKey'
import { deleteApiKey, getApiKeyStatus, saveApiKey } from '../../lib/apiKeyRepo'
import { useLiveQuery } from '../../lib/useLiveQuery'

interface Props {
  onBack: () => void
}

const AI_STUDIO_URL = 'https://aistudio.google.com/apikey'
const INPUT_ID = 'api-key'

/** 設定 > 写真解析の API キー（登録・末尾4文字の表示・削除） */
export function ApiKeyScreen({ onBack }: Props) {
  const status = useLiveQuery(getApiKeyStatus, [])
  const [changing, setChanging] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const toast = useToast()

  if (status.status !== 'ready') {
    return (
      <section className="screen">
        <button type="button" className="back-button" onClick={onBack}>
          ‹ 設定
        </button>
        <h1 className="screen__title">写真解析の API キー</h1>
      </section>
    )
  }

  const saved = status.value
  const showForm = saved === null || changing

  return (
    <section className="screen">
      <button type="button" className="back-button" onClick={onBack}>
        ‹ 設定
      </button>
      <h1 className="screen__title">写真解析の API キー</h1>
      <p className="screen__lead">
        食事の写真からカロリーを推定するときに使う、Google の Gemini API のキーです。キーはこの端末の中だけに保存し、写真を解析するときだけ Google に送ります。
      </p>

      <section className="card api-key-card" aria-labelledby="api-key-title">
        <h2 className="card__title" id="api-key-title">
          {saved === null ? 'キーを登録する' : '登録済みのキー'}
        </h2>

        {saved !== null && (
          <>
            <p className="api-key__saved">
              <span className="api-key__dots" aria-hidden="true">
                ••••••••
              </span>
              <span className="visually-hidden">末尾</span>
              <span className="api-key__last4 number">{saved.last4}</span>
            </p>
            <p className="backup-note">
              キーは末尾の4文字だけを表示します。データの書き出しファイルにも入りません。
            </p>
          </>
        )}

        {showForm ? (
          <ApiKeyForm
            changing={saved !== null}
            onCancel={() => setChanging(false)}
            onSaved={() => {
              setChanging(false)
              toast.show('API キーを保存しました')
            }}
          />
        ) : (
          <div className="button-stack">
            <button type="button" className="button button--secondary" onClick={() => setChanging(true)}>
              キーを変更
            </button>
            <button
              type="button"
              className="button button--caution-outline"
              onClick={() => setConfirmingDelete(true)}
            >
              キーを削除
            </button>
          </div>
        )}
      </section>

      <details className="api-key-help">
        <summary className="api-key-help__summary">キーの取り方</summary>
        <ol className="api-key-help__steps">
          <li>下のボタンから Google AI Studio を開き、Google アカウントでログインします。</li>
          <li>API キーの画面で新しいキーを作り、コピーします。</li>
          <li>この画面に戻って貼り付け、「保存する」を押します。</li>
        </ol>
        <a
          className="button button--secondary api-key-help__link"
          href={AI_STUDIO_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          Google AI Studio を開く
        </a>
        <p className="backup-note">
          無料枠で使うと、送った写真が Google のサービス改善に使われることがあります。キーはパスワードと同じように、ほかの人に見せないでください。
        </p>
      </details>

      {confirmingDelete && (
        <DeleteConfirmDialog
          onClose={() => setConfirmingDelete(false)}
          onDone={() => {
            setConfirmingDelete(false)
            setChanging(false)
            toast.show('API キーを削除しました')
          }}
        />
      )}
      <Toast toast={toast.toast} onHide={toast.hide} />
    </section>
  )
}

interface FormProps {
  /** すでにキーがあり、別のキーに変えるとき true（「やめる」を出す） */
  changing: boolean
  onCancel: () => void
  onSaved: () => void
}

function ApiKeyForm({ changing, onCancel, onSaved }: FormProps) {
  const [value, setValue] = useState('')
  const [visible, setVisible] = useState(false)
  const [error, setError] = useState<string | undefined>()
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    const result = validateApiKey(value)
    if (!result.ok) {
      setError(result.error)
      return
    }
    setSaving(true)
    setError(undefined)
    try {
      await saveApiKey(result.key)
      setValue('')
      onSaved()
    } catch (e) {
      console.error(e)
      setError('保存できませんでした。もう一度お試しください。')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <Field
        id={INPUT_ID}
        label={changing ? '新しい API キー' : 'API キー'}
        hint="Google AI Studio で作ったキーを貼り付けてください。"
        error={error}
      >
        <div className="input-box" data-invalid={!!error || undefined}>
          {/* パスワードの保存を勧められないように type は text にして、表示だけ伏せ字にする */}
          <input
            id={INPUT_ID}
            className="input-box__input input-box__input--text api-key__input"
            type="text"
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="done"
            data-masked={!visible || undefined}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                e.preventDefault()
                void handleSave()
              }
            }}
            aria-invalid={!!error || undefined}
            aria-describedby={describedBy(INPUT_ID, true, error)}
          />
          <button
            type="button"
            className="api-key__toggle"
            aria-pressed={visible}
            aria-controls={INPUT_ID}
            onClick={() => setVisible((v) => !v)}
          >
            {visible ? '隠す' : '表示'}
          </button>
        </div>
      </Field>
      <div className="button-stack">
        <button type="button" className="button button--primary" onClick={handleSave} disabled={saving}>
          保存する
        </button>
        {changing && (
          <button type="button" className="button button--secondary" onClick={onCancel} disabled={saving}>
            やめる
          </button>
        )}
      </div>
    </>
  )
}

interface ConfirmProps {
  onClose: () => void
  onDone: () => void
}

function DeleteConfirmDialog({ onClose, onDone }: ConfirmProps) {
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
      await deleteApiKey()
      onDone()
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
      aria-labelledby="api-key-delete-title"
      aria-describedby="api-key-delete-text"
      onClose={onClose}
      onCancel={onClose}
    >
      <div className="sheet__body">
        <h2 className="sheet__title" id="api-key-delete-title">
          API キーを削除しますか？
        </h2>
        <p className="delete-confirm__text" id="api-key-delete-text">
          この端末からキーを消します。写真からのカロリー推定を使うときは、もう一度キーを登録してください。記録したデータはそのままです。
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
