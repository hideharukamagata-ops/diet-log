interface Props {
  message: string | null
}

/** 保存したときなどの短いお知らせ（タブバーの上に出る） */
export function Toast({ message }: Props) {
  return (
    <p className="toast" role="status" data-visible={!!message || undefined}>
      {message}
    </p>
  )
}
