import { liveQuery } from 'dexie'
import { useEffect, useState, type DependencyList } from 'react'

export type LiveQueryState<T> =
  | { status: 'loading' }
  | { status: 'ready'; value: T }
  | { status: 'error'; error: unknown }

/**
 * IndexedDB の内容を読み、データが変わったら自動で読み直す。
 * （Dexie 本体の liveQuery を使う。追加のライブラリは使わない）
 */
export function useLiveQuery<T>(query: () => Promise<T>, deps: DependencyList): LiveQueryState<T> {
  const [state, setState] = useState<LiveQueryState<T>>({ status: 'loading' })

  useEffect(() => {
    const subscription = liveQuery(query).subscribe({
      next: (value) => setState({ status: 'ready', value }),
      error: (error: unknown) => setState({ status: 'error', error }),
    })
    return () => subscription.unsubscribe()
    // 読み直す条件は呼び出し側が deps で指定する
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  return state
}
