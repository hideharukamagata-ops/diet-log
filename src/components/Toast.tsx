import type { ToastState } from './useToast'

interface Props {
  toast: ToastState | null
  onHide: () => void
}

/** 保存したときなどの短いお知らせ（タブバーの上に出る）。「取り消す」などのボタンもつけられる */
export function Toast({ toast, onHide }: Props) {
  return (
    <div
      className="toast"
      role="status"
      data-visible={!!toast || undefined}
      data-has-action={!!toast?.action || undefined}
    >
      <span className="toast__message">{toast?.message}</span>
      {toast?.action && (
        <button
          type="button"
          className="toast__action"
          onClick={() => {
            const action = toast.action
            onHide()
            action?.onClick()
          }}
        >
          {toast.action.label}
        </button>
      )}
    </div>
  )
}
