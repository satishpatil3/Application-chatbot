import { createRoot } from 'react-dom/client'
import { AuthProvider }  from './context/AuthProvider'
import './index.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <AuthProvider>
    <App />
  </AuthProvider>
)