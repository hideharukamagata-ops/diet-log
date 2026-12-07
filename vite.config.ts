import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig(({ command, isPreview }) => ({
  // GitHub Pages では https://<ユーザー名>.github.io/diet-log/ で公開されるため、
  // ビルドと npm run preview ではパスの先頭を /diet-log/ にする（開発サーバーは / のまま）
  base: command === 'build' || isPreview ? '/diet-log/' : '/',
  plugins: [
    react(),
    // ホーム画面に追加したときのアプリ情報（manifest）と、オフラインで開くための Service Worker
    VitePWA({
      // 入力中に勝手に読み込み直さないように、更新は「更新する」を押したときだけ（usePwaUpdate）
      registerType: 'prompt',
      // 登録はアプリの中（usePwaUpdate）で行う
      injectRegister: false,
      // アイコンは下の globPatterns で保存するので、二重に入れない
      includeManifestIcons: false,
      manifest: {
        id: '/diet-log/',
        name: '体重メモ',
        short_name: '体重メモ',
        description: '体重と食事を記録して、7日平均のトレンドを見るアプリ',
        lang: 'ja',
        display: 'standalone',
        background_color: '#f3f5f8',
        theme_color: '#f3f5f8',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          // 絵は中央の円の中に収めてあるので、丸く切り抜かれても使える
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // アプリの画面・アイコンをすべて端末に保存して、電波がなくても開けるようにする
        // （Gemini API への送信は保存しない。写真の解析はオンラインのときだけ）
        globPatterns: ['**/*.{js,css,html,svg,png}'],
      },
    }),
  ],
  server: {
    // 同じWi-FiのiPhoneから開けるように、LANの別の端末からの接続も受け付ける
    host: true,
    // ポートを5173に固定（使用中ならエラーにする。ファイアウォールの許可をポートで管理しやすくするため）
    port: 5173,
    strictPort: true,
  },
  test: {
    // 計算ロジックのテストだけなので、ブラウザ環境は使わない
    environment: 'node',
  },
}))
