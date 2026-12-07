import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { requestPersistentStorage } from './lib/storage'

// 保存したデータをブラウザが自動で消さないように頼む（結果を待たずに画面を出す）
void requestPersistentStorage(navigator.storage)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
