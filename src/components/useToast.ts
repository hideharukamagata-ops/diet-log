import { useCallback, useEffect, useRef, useState } from 'react'

const TOAST_MS = 2500

/** 短いお知らせを出して、しばらくしたら消す */
export function useToast() {
  const [message, setMessage] = useState<string | null>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const show = useCallback((text: string) => {
    setMessage(text)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setMessage(null), TOAST_MS)
  }, [])

  return { message, show }
}
