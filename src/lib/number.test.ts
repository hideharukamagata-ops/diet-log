import { describe, expect, it } from 'vitest'
import { parseDecimal, roundTo1 } from './number'

describe('parseDecimal', () => {
  it('半角の数字と小数を読める', () => {
    expect(parseDecimal('65.4')).toBe(65.4)
    expect(parseDecimal(' 170 ')).toBe(170)
  })

  it('全角の数字とピリオドも読める', () => {
    expect(parseDecimal('６５．４')).toBe(65.4)
  })

  it('数値でないものは null', () => {
    expect(parseDecimal('')).toBeNull()
    expect(parseDecimal('abc')).toBeNull()
    expect(parseDecimal('1e3')).toBeNull()
    expect(parseDecimal('-5')).toBeNull()
    expect(parseDecimal('65.')).toBeNull()
  })
})

describe('roundTo1', () => {
  it('小数第1位に丸める', () => {
    expect(roundTo1(65.44)).toBe(65.4)
    expect(roundTo1(65.45)).toBe(65.5)
  })
})
