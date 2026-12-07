import type { ReactNode } from 'react'

interface Props {
  title: string
  children: ReactNode
}

/** 各画面の共通の枠（大きな見出し＋本文） */
export function Screen({ title, children }: Props) {
  return (
    <section className="screen">
      <h1 className="screen__title">{title}</h1>
      {children}
    </section>
  )
}
