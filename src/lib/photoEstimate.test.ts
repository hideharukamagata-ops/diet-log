import { describe, expect, it } from 'vitest'
import { fitWithin } from './image'
import {
  checkItemsForSave,
  estimateErrorView,
  mealNameWithAmount,
  sumEditableKcal,
  toEditableItems,
  type EditableItem,
} from './photoEstimate'

const items = toEditableItems([
  { name: 'ご飯', amount: '茶碗1杯', kcal: 250, kcalMin: 200, kcalMax: 300, confidence: 'high' },
  { name: '唐揚げ', amount: '4個', kcal: 380, kcalMin: 300, kcalMax: 460, confidence: 'medium' },
  { name: 'サラダ', amount: '', kcal: 50, kcalMin: 30, kcalMax: 90, confidence: 'low' },
])
const edit = (list: EditableItem[], key: string, changes: Partial<EditableItem>) =>
  list.map((item) => (item.key === key ? { ...item, ...changes } : item))

describe('toEditableItems', () => {
  it('入力欄の値（文字）にし、行ごとに別々の key を付ける', () => {
    expect(items[0]).toMatchObject({ name: 'ご飯', amount: '茶碗1杯', kcal: '250', confidence: 'high' })
    expect(new Set(items.map((i) => i.key)).size).toBe(3)
  })
})

describe('sumEditableKcal', () => {
  it('合計する', () => {
    expect(sumEditableKcal(items)).toBe(680)
  })

  it('削除・編集したあとの合計', () => {
    const removed = items.filter((i) => i.key !== items[1].key)
    expect(sumEditableKcal(removed)).toBe(300)
    expect(sumEditableKcal(edit(items, items[0].key, { kcal: '１５０' }))).toBe(580)
    expect(sumEditableKcal([])).toBe(0)
  })

  it('入力途中（空・数字以外）は 0 として数える', () => {
    expect(sumEditableKcal(edit(items, items[0].key, { kcal: '' }))).toBe(430)
    expect(sumEditableKcal(edit(items, items[0].key, { kcal: 'abc' }))).toBe(430)
  })
})

describe('mealNameWithAmount', () => {
  it('「ご飯（茶碗1杯）」の形。量が空なら名前だけ', () => {
    expect(mealNameWithAmount(' ご飯 ', ' 茶碗1杯 ')).toBe('ご飯（茶碗1杯）')
    expect(mealNameWithAmount('サラダ', '  ')).toBe('サラダ')
  })
})

describe('checkItemsForSave', () => {
  it('問題なければ、量をつないだ品名と整数の kcal にする', () => {
    expect(checkItemsForSave(items)).toEqual({
      ok: true,
      meals: [
        { name: 'ご飯（茶碗1杯）', kcal: 250 },
        { name: '唐揚げ（4個）', kcal: 380 },
        { name: 'サラダ', kcal: 50 },
      ],
    })
  })

  it('手で直した値を使う（小数は丸める）', () => {
    const r = checkItemsForSave(edit(items, items[1].key, { name: '鶏の唐揚げ', amount: '3個', kcal: '285.6' }))
    expect(r.ok && r.meals[1]).toEqual({ name: '鶏の唐揚げ（3個）', kcal: 286 })
  })

  it('料理名が空・kcal が範囲外なら、その行にメッセージ', () => {
    const r = checkItemsForSave(edit(edit(items, items[0].key, { name: ' ' }), items[2].key, { kcal: '6000' }))
    expect(r.ok).toBe(false)
    if (!r.ok) {
      expect(r.errors[items[0].key].name).toBe('料理名を入力してください')
      expect(r.errors[items[2].key].kcal).toContain('0〜5,000')
      expect(r.errors[items[1].key]).toBeUndefined()
    }
  })

  it('量とつないで40文字を超えたら知らせる', () => {
    const r = checkItemsForSave(edit(items, items[0].key, { name: 'あ'.repeat(30), amount: 'い'.repeat(9) }))
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.errors[items[0].key].name).toContain('40文字以内')
  })
})

describe('estimateErrorView', () => {
  it('1日の上限は決めた文言で、もう一度は勧めない', () => {
    expect(estimateErrorView('rate_limit_daily')).toEqual({
      message: '今日の解析回数の上限に達しました。手入力で記録してください',
      canRetry: false,
      showSettings: false,
    })
  })

  it('1分あたりの上限は、時間をおいてもう一度', () => {
    const v = estimateErrorView('rate_limit_minute')
    expect(v.message).toContain('少し時間をおいて')
    expect(v.canRetry).toBe(true)
  })

  it('キーのエラーは設定へ案内する', () => {
    expect(estimateErrorView('invalid_key')).toMatchObject({ canRetry: false, showSettings: true })
  })

  it('通信・時間切れ・形の違い・サーバーは「うまく解析できませんでした」＋もう一度', () => {
    for (const e of ['network', 'timeout', 'bad_response', 'server'] as const) {
      const v = estimateErrorView(e)
      expect(v.message.startsWith('うまく解析できませんでした')).toBe(true)
      expect(v.canRetry).toBe(true)
    }
  })
})

describe('fitWithin（写真の縮小後の大きさ）', () => {
  it('長辺を 1024 にそろえる（縦長・横長）', () => {
    expect(fitWithin(4032, 3024)).toEqual({ width: 1024, height: 768 })
    expect(fitWithin(3024, 4032)).toEqual({ width: 768, height: 1024 })
  })

  it('小さい写真は拡大しない', () => {
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 })
    expect(fitWithin(1024, 1024)).toEqual({ width: 1024, height: 1024 })
  })
})
