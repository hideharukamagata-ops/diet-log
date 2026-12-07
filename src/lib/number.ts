/**
 * 入力欄の文字を数値にする。全角数字・全角ピリオドも受け付ける。
 * 数値として読めないときは null。
 */
export function parseDecimal(input: string): number | null {
  const normalized = input
    .trim()
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[．。]/g, '.')
  if (!/^\d+(\.\d+)?$/.test(normalized)) return null
  return Number(normalized)
}

/** 小数第1位に丸める（体重・身長用） */
export function roundTo1(value: number): number {
  return Math.round(value * 10) / 10
}
