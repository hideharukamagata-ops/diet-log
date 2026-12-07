/**
 * ファイルを端末に保存する。
 * iPhone では共有シート（「"ファイル"に保存」など）を開く。共有できない環境ではダウンロードする。
 * 共有シートを開くには「ボタンを押した直後」である必要があるため、
 * 呼ぶ前に時間のかかる処理（DB の読み込みなど）をはさまないこと。
 */
export type SaveFileResult = 'shared' | 'downloaded' | 'cancelled'

export async function saveFile(file: File): Promise<SaveFileResult> {
  if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: file.name })
      return 'shared'
    } catch (error) {
      // 共有シートを閉じただけのとき
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled'
      throw error
    }
  }
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
  return 'downloaded'
}
