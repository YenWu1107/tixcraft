import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { AuthProvider } from './context/AuthContext'
import { PurchaseProvider } from './context/PurchaseContext'
import './styles/global.css'
import './tracker/tracker' // Week 10：載入後 window.UITracker 就可使用

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <PurchaseProvider>
          <App />
        </PurchaseProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
