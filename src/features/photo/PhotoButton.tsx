import { useRef, useState, type ChangeEvent } from 'react'
import { getApiKeyStatus } from '../../lib/apiKeyRepo'
import { useLiveQuery } from '../../lib/useLiveQuery'
import { useOnline } from './useOnline'

interface Props {
  onPhoto: (file: File) => void
  onOpenSettings: () => void
  onManual: () => void
}

/**
 * 食事画面の「📷 写真で記録」。
 * 押すと iPhone の選択メニュー（写真を撮る／写真ライブラリ）が出る。
 * capture 属性を付けるとカメラしか選べなくなるので付けない。
 */
export function PhotoButton({ onPhoto, onOpenSettings, onManual }: Props) {
  const online = useOnline()
  // カメラはボタンを押した直後にしか開けないので、キーがあるかは先に読んでおく
  const keyStatus = useLiveQuery(getApiKeyStatus, [])
  const [showKeyNotice, setShowKeyNotice] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleClick = () => {
    if (keyStatus.status === 'ready' && keyStatus.value === null) {
      setShowKeyNotice(true)
      return
    }
    setShowKeyNotice(false)
    inputRef.current?.click()
  }

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    // 同じ写真をもう一度選んでも反応するように、選択を空に戻す
    event.target.value = ''
    if (file) onPhoto(file)
  }

  return (
    <div className="photo-entry">
      <input
        ref={inputRef}
        id="photo-file"
        className="visually-hidden"
        type="file"
        accept="image/*"
        tabIndex={-1}
        aria-hidden="true"
        onChange={handleChange}
      />
      <button
        type="button"
        className="button button--secondary photo-entry__button"
        onClick={handleClick}
        disabled={!online || keyStatus.status !== 'ready'}
        aria-describedby={!online ? 'photo-offline' : undefined}
      >
        <span aria-hidden="true">📷</span> 写真で記録
      </button>
      {!online && (
        <p className="photo-entry__note" id="photo-offline">
          オフラインのため、写真の解析は使えません。下の「入力して記録」から手入力で記録できます。
        </p>
      )}
      {online && showKeyNotice && (
        <div className="photo-entry__notice" role="alert">
          <p className="photo-entry__notice-text">写真の解析には Gemini の API キーが必要です。設定で登録してください。</p>
          <div className="photo-entry__actions">
            <button type="button" className="button button--primary photo-entry__action" onClick={onOpenSettings}>
              設定を開く
            </button>
            <button
              type="button"
              className="button button--secondary photo-entry__action"
              onClick={() => {
                setShowKeyNotice(false)
                onManual()
              }}
            >
              手入力で記録する
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
