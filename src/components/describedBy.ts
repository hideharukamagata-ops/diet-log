/** aria-describedby 用: 説明かエラーのどちらか表示中のもの */
export function describedBy(id: string, hasHint: boolean, error?: string): string | undefined {
  if (error) return `${id}-error`
  if (hasHint) return `${id}-hint`
  return undefined
}
