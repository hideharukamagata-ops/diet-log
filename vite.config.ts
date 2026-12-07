import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    // 計算ロジックのテストだけなので、ブラウザ環境は使わない
    environment: 'node',
  },
})
