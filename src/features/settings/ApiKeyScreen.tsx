import { useEffect, useRef, useState } from 'react'
import { CopyField } from '../../components/CopyField'
import { describedBy } from '../../components/describedBy'
import { Field } from '../../components/Field'
import { Toast } from '../../components/Toast'
import { useToast } from '../../components/useToast'
import { apiKeyWebsitePattern, validateApiKey } from '../../lib/apiKey'
import { deleteApiKey, getApiKeyStatus, saveApiKey } from '../../lib/apiKeyRepo'
import { PHOTO_DAILY_CONFIRM_COUNT } from '../../lib/photoUsage'
import { getPhotoUsage } from '../../lib/photoUsageRepo'
import { useLiveQuery } from '../../lib/useLiveQuery'

interface Props {
  onBack: () => void
}

const AI_STUDIO_URL = 'https://aistudio.google.com/apikey'
const CLOUD_CREDENTIALS_URL = 'https://console.cloud.google.com/apis/credentials'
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

      <FreeTierHelp />

      <KeyRestrictionHelp />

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

/**
 * 無料枠で使えているかの確かめ方。
 * アプリからはキーが無料枠か有料かを知る方法がないので、AI Studio で見てもらう。
 */
function FreeTierHelp() {
  const usage = useLiveQuery(() => getPhotoUsage(), [])

  return (
    <details className="api-key-help">
      <summary className="api-key-help__summary">無料枠で使えているか確かめる</summary>
      <p className="backup-note">
        このアプリからは、キーが無料枠か有料かを確かめられません。Google AI Studio で次のように確かめてください。
      </p>
      <ol className="api-key-help__steps">
        <li>下のボタンから Google AI Studio の API キーの画面を開きます。</li>
        <li>このアプリに登録したキーの行で、「Billing Tier」の欄を見ます。</li>
        <li>
          「Set up billing」と出ていれば、支払い方法を登録していない無料枠です。料金はかかりません。「Tier 1」などと出ていれば有料です。
        </li>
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
        支払い方法を登録して前払いをしない限り、有料にはなりません。無料枠では、1日の上限に達すると解析できなくなるだけです。有料にした場合は、AI Studio で1か月に使う金額の上限を決められます。画面の項目名は変わることがあります。
      </p>
      {usage.status === 'ready' && (
        <p className="api-key-usage">
          この端末での今日の写真の解析: <span className="number">{usage.value.count}</span> 回
          <span className="api-key-usage__sub">
            {PHOTO_DAILY_CONFIRM_COUNT}回に達すると、次の解析の前に確認します。
          </span>
        </p>
      )}
    </details>
  )
}

/** キーの使い道を絞る手順（万一キーが漏れても、ほかのサイトや別の API では使えないようにする） */
function KeyRestrictionHelp() {
  const pattern = apiKeyWebsitePattern(window.location.origin)

  return (
    <details className="api-key-help">
      <summary className="api-key-help__summary">キーの使い道を絞る（おすすめ）</summary>
      <p className="backup-note">
        万一キーが他人に知られても悪用されにくいように、このアプリからの写真解析にだけ使えるよう制限をかけます。キーを作ったあとに一度だけ行います。
      </p>
      <ol className="api-key-help__steps">
        <li>下のボタンから Google Cloud の「認証情報」の画面を開き、作ったキーを選びます。</li>
        <li>
          「アプリケーションの制限」で「ウェブサイト」を選び、次のアドレスを追加します。
          <CopyField value={pattern} />
        </li>
        <li>「API の制限」で「キーを制限」を選び、「Generative Language API」だけにチェックを入れて保存します。</li>
      </ol>
      <a
        className="button button--secondary api-key-help__link"
        href={CLOUD_CREDENTIALS_URL}
        target="_blank"
        rel="noopener noreferrer"
      >
        Google Cloud の認証情報を開く
      </a>
      <p className="backup-note">
        アドレスは末尾の「/*」まで入れてください（「/diet-log/」は付けません）。制限が効くまで数分かかることがあります。画面の項目名は変わることがあります。
      </p>
    </details>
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
