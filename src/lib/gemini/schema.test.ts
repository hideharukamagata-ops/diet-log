import { describe, expect, it } from 'vitest'
import { parseMealEstimate } from './schema'

const item = (over: Record<string, unknown> = {}) => ({
  name: '唐揚げ',
  amount: '4個',
  kcal: 380,
  kcalMin: 300,
  kcalMax: 460,
  confidence: 'medium',
  ...over,
})
const parse = (value: unknown) => parseMealEstimate(JSON.stringify(value))
const reasonOf = (value: unknown) => {
  const r = parse(value)
  return r.ok ? null : r.reason
}

describe('parseMealEstimate', () => {
  it('正しい形なら料理の一覧にする（前後の空白は取る）', () => {
    const r = parse({ status: 'ok', items: [item({ name: ' ご飯 ', amount: '茶碗1杯 ', kcal: 250, kcalMin: 200, kcalMax: 300, confidence: 'high' }), item()] })
    expect(r).toEqual({
      ok: true,
      estimate: {
        status: 'ok',
        items: [
          { name: 'ご飯', amount: '茶碗1杯', kcal: 250, kcalMin: 200, kcalMax: 300, confidence: 'high' },
          { name: '唐揚げ', amount: '4個', kcal: 380, kcalMin: 300, kcalMax: 460, confidence: 'medium' },
        ],
      },
    })
  })

  it('食べ物がないときは no_food', () => {
    expect(parse({ status: 'no_food', items: [] })).toEqual({ ok: true, estimate: { status: 'no_food' } })
  })

  it('ok でも料理がひとつもなければ no_food として扱う', () => {
    expect(parse({ status: 'ok', items: [] })).toEqual({ ok: true, estimate: { status: 'no_food' } })
  })

  it('```json で囲まれていても読める', () => {
    const r = parseMealEstimate('```json\n' + JSON.stringify({ status: 'ok', items: [item()] }) + '\n```')
    expect(r.ok).toBe(true)
  })

  it('JSON でなければエラー', () => {
    expect(parseMealEstimate('唐揚げは380kcalです').ok).toBe(false)
    expect(parseMealEstimate('[1,2]').ok).toBe(false)
  })

  it('status や items の形が違えばエラー', () => {
    expect(reasonOf({ status: 'done', items: [] })).toContain('status')
    expect(reasonOf({ status: 'ok', items: {} })).toContain('items')
    expect(reasonOf({ status: 'ok' })).toContain('items')
    expect(reasonOf({ status: 'ok', items: Array.from({ length: 21 }, () => item()) })).toContain('多すぎ')
  })

  it('項目が欠けている・型が違えばエラー（何品目かを伝える）', () => {
    const { name: _name, ...noName } = item()
    void _name
    expect(reasonOf({ status: 'ok', items: [item(), noName] })).toBe('2品目の料理名がありません')
    expect(reasonOf({ status: 'ok', items: [item({ amount: 4 })] })).toContain('量が文字ではありません')
    expect(reasonOf({ status: 'ok', items: [item({ kcal: '380' })] })).toContain('整数ではありません')
    expect(reasonOf({ status: 'ok', items: ['唐揚げ'] })).toContain('料理の形ではありません')
  })

  it('kcal が整数でない・範囲外ならエラー（境界: 0 と 5000 はOK）', () => {
    expect(reasonOf({ status: 'ok', items: [item({ kcal: 380.5 })] })).toContain('整数')
    expect(reasonOf({ status: 'ok', items: [item({ kcalMin: -1 })] })).toContain('整数')
    expect(reasonOf({ status: 'ok', items: [item({ kcalMax: 5001 })] })).toContain('整数')
    expect(parse({ status: 'ok', items: [item({ kcal: 0, kcalMin: 0, kcalMax: 5000 })] }).ok).toBe(true)
  })

  it('kcalMin ≤ kcal ≤ kcalMax でなければエラー', () => {
    expect(reasonOf({ status: 'ok', items: [item({ kcal: 500 })] })).toContain('幅の中')
    expect(reasonOf({ status: 'ok', items: [item({ kcalMin: 400 })] })).toContain('幅の中')
  })

  it('確信度が high・medium・low 以外ならエラー', () => {
    expect(reasonOf({ status: 'ok', items: [item({ confidence: '高' })] })).toContain('確信度')
  })

  it('料理名が空・長すぎればエラー', () => {
    expect(reasonOf({ status: 'ok', items: [item({ name: '  ' })] })).toContain('料理名がありません')
    expect(reasonOf({ status: 'ok', items: [item({ name: 'あ'.repeat(41) })] })).toContain('長すぎ')
  })
})
