import { useState } from 'react'

/** アドレスなどを表示して、「コピー」ボタンで写せるようにする */
export function CopyField({ value }: { value: string }) {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle')

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setState('done')
    } catch {
      setState('failed')
    }
  }

  return (
    <>
      <span className="copy-field">
        <code className="copy-field__value">{value}</code>
        <button type="button" className="copy-field__button" onClick={copy}>
          {state === 'done' ? 'コピーしました' : 'コピー'}
        </button>
      </span>
      {state === 'failed' && (
        <span className="field__error copy-field__error" role="alert">
          コピーできませんでした。長押しで選んでコピーしてください。
        </span>
      )}
    </>
  )
}
