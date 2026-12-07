import { isRunningAsApp } from '../lib/install'

/** 開いている間は変わらないので、読み込んだときに1回だけ調べる */
export const RUNNING_AS_APP =
  typeof window !== 'undefined' &&
  isRunningAsApp({
    navigatorStandalone: (navigator as Navigator & { standalone?: boolean }).standalone,
    displayModeStandalone: window.matchMedia('(display-mode: standalone)').matches,
  })

/** このアプリのアドレス（Safari で開くときに使う） */
export const APP_URL = typeof window !== 'undefined' ? `${window.location.origin}${import.meta.env.BASE_URL}` : ''
