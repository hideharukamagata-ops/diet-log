/**
 * 写真を Gemini に送る前に、端末の中で小さくする（長辺 1024px、JPEG）。
 * 写真はメモリの上にだけ置き、保存はしない。
 */

export const PHOTO_MAX_SIDE = 1024
export const PHOTO_JPEG_QUALITY = 0.8

/** 長辺が maxSide に収まる大きさ。元より大きくはしない */
export function fitWithin(width: number, height: number, maxSide = PHOTO_MAX_SIDE) {
  const longSide = Math.max(width, height)
  if (longSide <= maxSide) return { width, height }
  const scale = maxSide / longSide
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

export interface PreparedPhoto {
  /** data:image/jpeg;base64,… の形（画面に小さく表示する） */
  dataUrl: string
  /** Gemini に送る base64（前置きなし） */
  base64: string
  width: number
  height: number
}

/**
 * 選んだ写真を縮小して JPEG にする（ブラウザの中だけで動く）。
 * <img> で読み込むと、iPhone の写真の向き（EXIF）が反映された大きさになる。
 */
export async function preparePhoto(file: Blob): Promise<PreparedPhoto> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const { width, height } = fitWithin(img.naturalWidth, img.naturalHeight)
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('canvas を使えません')
    ctx.drawImage(img, 0, 0, width, height)
    const dataUrl = canvas.toDataURL('image/jpeg', PHOTO_JPEG_QUALITY)
    // 縮小に使った canvas の中身は、すぐに手放す
    canvas.width = 0
    canvas.height = 0
    return { dataUrl, base64: dataUrl.slice(dataUrl.indexOf(',') + 1), width, height }
  } finally {
    URL.revokeObjectURL(url)
  }
}
