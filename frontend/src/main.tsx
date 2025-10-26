import './style.css'
import React from 'react'
import ReactDOM from 'react-dom/client'
import AppRouter from './routes'
import { NotificationProvider } from './contexts/NotificationContext'
import { initializeChatStorage } from './lib/chatStorage'

// Инициализируем хранилище чатов
initializeChatStorage()

function App() {
  return (
    <NotificationProvider>
      <div className="min-h-screen bg-gradient-to-b from-indigo-50 to-white">
        <AppRouter />
      </div>
    </NotificationProvider>
  )
}

ReactDOM.createRoot(document.getElementById('app')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)


