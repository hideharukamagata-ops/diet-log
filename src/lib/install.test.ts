import { describe, expect, it } from 'vitest'
import { isRunningAsApp } from './install'

describe('isRunningAsApp', () => {
  it('iPhone のホーム画面から開いたとき（navigator.standalone）', () => {
    expect(isRunningAsApp({ navigatorStandalone: true, displayModeStandalone: false })).toBe(true)
  })

  it('display-mode が standalone のとき', () => {
    expect(isRunningAsApp({ displayModeStandalone: true })).toBe(true)
  })

  it('Safari のタブで開いているとき', () => {
    expect(isRunningAsApp({ navigatorStandalone: false, displayModeStandalone: false })).toBe(false)
    expect(isRunningAsApp({ displayModeStandalone: false })).toBe(false)
  })
})
