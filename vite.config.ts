import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig(({ command, isPreview }) => ({
  // GitHub Pages では https://<ユーザー名>.github.io/diet-log/ で公開されるため、
  // ビルドと npm run preview ではパスの先頭を /diet-log/ にする（開発サーバーは / のまま）
  base: command === 'build' || isPreview ? '/diet-log/' : '/',
  plugins: [react()],
  test: {
    // 計算ロジックのテストだけなので、ブラウザ環境は使わない
    environment: 'node',
  },
}))
