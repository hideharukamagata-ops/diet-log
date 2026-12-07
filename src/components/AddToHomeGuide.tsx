import { useEffect, useRef } from 'react'
import { CopyField } from './CopyField'
import { APP_URL, RUNNING_AS_APP } from './runningAsApp'

/** Safari の共有ボタン（四角から上向きの矢印）の形 */
function ShareIcon() {
  return (
    <svg
      className="add-home__icon"
      viewBox="0 0 24 24"
      width="20"
      height="20"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M8 9H6.5A1.5 1.5 0 0 0 5 10.5v9A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-9A1.5 1.5 0 0 0 17.5 9H16" />
      <path d="M12 14V3M8.5 6.5 12 3l3.5 3.5" />
    </svg>
  )
}

/** Safari でホーム画面に追加する手順 */
function SafariSteps() {
  return (
    <ol className="add-home__steps">
      <li>
        Safari の画面の下にある共有ボタン
        <span className="add-home__icon-box">
          <ShareIcon />
        </span>
        を押します。見当たらないときは、画面下の「…」を押してから「共有」を押します。
      </li>
      <li>出てきた一覧を上にスクロールして、「ホーム画面に追加」を押します。</li>
      <li>「Webアプリとして開く」がオンになっていることを確かめて、右上の「追加」を押します。</li>
      <li>ホーム画面にできた「体重メモ」のアイコンから開きます。</li>
    </ol>
  )
}

interface Props {
  /** この画面ですでに記録しているか（Safari で記録したデータは、ホーム画面のアプリに引き継がれないため） */
  hasData: boolean
  onClose: () => void
}

/**
 * ホーム画面に追加する方法の案内。
 * iPhone ではページの側から追加できないので、Safari での操作を説明する。
 * すでにホーム画面のアプリで開いているときは、追加し直す手順（データの引き継ぎ方）を出す。
 */
export function AddToHomeDialog({ hasData, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
    closeRef.current?.focus()
  }, [])

  return (
    <dialog
      ref={dialogRef}
      className="sheet"
      aria-labelledby="add-home-title"
      onClose={onClose}
      onCancel={onClose}
    >
      <div className="sheet__body add-home">
        {RUNNING_AS_APP ? (
          <>
            <h2 className="sheet__title" id="add-home-title">
              ホーム画面に追加し直すとき
            </h2>
            <p className="add-home__lead">
              このアプリは、すでにホーム画面から開いています。アイコンを新しくしたいときなどに追加し直す場合は、次の順に行ってください。
            </p>
            <ol className="add-home__steps">
              <li>設定の「データの書き出し・読み込み」で書き出して、「ファイル」に保存します。</li>
              <li>ホーム画面の今のアイコンを削除します。そのアイコンに保存した記録も消えます。</li>
              <li>
                Safari で次のアドレスを開き、下の手順でホーム画面に追加します。
                <CopyField value={APP_URL} />
              </li>
              <li>新しいアイコンから開き、はじめの設定の画面の「書き出したデータを読み込む」で戻します。</li>
            </ol>
            <h3 className="add-home__subtitle">Safari での追加のしかた</h3>
            <SafariSteps />
          </>
        ) : (
          <>
            <h2 className="sheet__title" id="add-home-title">
              ホーム画面に追加する方法
            </h2>
            <p className="add-home__lead">
              iPhone では、ボタンひとつでは追加できません。次の手順で Safari から追加してください。
            </p>
            <SafariSteps />
            <p className="add-home__note">
              {hasData
                ? 'Safari で開いているこの画面と、ホーム画面のアプリでは、記録が別々に保存されます。ここで記録したデータを引き継ぐときは、先に設定の「データの書き出し・読み込み」で書き出し、ホーム画面のアプリのはじめの設定で「書き出したデータを読み込む」から戻してください。'
                : 'Safari で開いているこの画面と、ホーム画面のアプリでは、記録が別々に保存されます。追加したら、ホーム画面のアイコンから開いて、はじめの設定をしてください。'}
            </p>
            <p className="add-home__note">
              LINE などのアプリの中で開いているときは、メニューから「Safari で開く」を選んでから行ってください。
            </p>
          </>
        )}
        <div className="button-stack sheet__buttons">
          <button type="button" className="button button--secondary" onClick={onClose} ref={closeRef}>
            閉じる
          </button>
        </div>
      </div>
    </dialog>
  )
}
