/**
 * ホーム画面に追加したアプリとして開いているか（Safari のタブで開いているのではないか）。
 * iPhone の Safari には、ページの側からホーム画面に追加する仕組みがないため、
 * アプリとして開いていないときは、追加のしかたを案内する。
 */
export function isRunningAsApp(env: {
  /** iPhone の Safari だけにある navigator.standalone */
  navigatorStandalone?: boolean
  /** CSS の display-mode: standalone に当てはまるか */
  displayModeStandalone: boolean
}): boolean {
  return env.navigatorStandalone === true || env.displayModeStandalone
}
