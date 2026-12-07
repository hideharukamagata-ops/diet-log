import { useCallback, useEffect, useRef, useState } from 'react'

const TOAST_MS = 2500
/** 「取り消す」などのボタンがあるときは、押せるように長めに出す */
const TOAST_WITH_ACTION_MS = 5000

export interface ToastAction {
  label: string
  onClick: () => void
}

export interface ToastState {
  message: string
  action?: ToastAction
}

/** 短いお知らせを出して、しばらくしたら消す */
export function useToast() {
  const [toast, setToast] = useState<ToastState | null>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const hide = useCallback(() => {
    window.clearTimeout(timer.current)
    setToast(null)
  }, [])

  const show = useCallback((message: string, action?: ToastAction) => {
    setToast({ message, action })
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToast(null), action ? TOAST_WITH_ACTION_MS : TOAST_MS)
  }, [])

  return { toast, show, hide }
}
