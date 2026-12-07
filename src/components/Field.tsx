import type { ReactNode } from 'react'

interface Props {
  /** 入力欄（または選択肢のまとまり）の id。ラベル・説明・エラーとの関連づけに使う */
  id: string
  label: string
  hint?: ReactNode
  error?: string
  /** 選択肢のまとまりのときは true（label ではなく見出しとして表示） */
  group?: boolean
  children: ReactNode
}

/** 入力欄の共通の枠（ラベル・説明・エラー） */
export function Field({ id, label, hint, error, group = false, children }: Props) {
  return (
    <div className="field">
      {group ? (
        <p className="field__label" id={`${id}-label`}>
          {label}
        </p>
      ) : (
        <label className="field__label" htmlFor={id}>
          {label}
        </label>
      )}
      {children}
      {hint && !error && (
        <p className="field__hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {error && (
        <p className="field__error" id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

