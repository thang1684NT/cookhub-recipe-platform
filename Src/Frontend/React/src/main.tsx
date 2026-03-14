// src/main.tsx
import React from 'react'
import ReactDOM from 'react-dom/client'

import App from './App.tsx'        // ← phải có .tsx nếu file App của bạn là .tsx
import './index.css'              // ← Tailwind chính thức hoạt động từ đây
import './styles/global.scss'

import { AuthProvider } from './contexts/AuthContext'
import { NotificationProvider } from './contexts/NotificationContext'

// Nếu bạn dùng React 18+ (hiện tại 2025 đều dùng React 18+)
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>

    <AuthProvider>
      <NotificationProvider>
        <App />
      </NotificationProvider>
    </AuthProvider>

  </React.StrictMode>
)