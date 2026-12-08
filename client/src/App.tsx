import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

import LoginPage from './pages/auth/LoginPage'
import SignupPage from './pages/auth/SignupPage'
import ChatPage from './pages/user/ChatPage'
import AdminPage from './pages/admin/AdminPage'

import ProtectedRoute from './components/common/ProtectedRoute'
import Loader from './components/common/Loader'
import { useAuth } from './hooks/useAuth'

const HomeRedirect = () => {
  const { user, isAuthenticated, loading } = useAuth()

  if (loading) {
    return <Loader message="Loading application..." />
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return (
    <Navigate
      to={user?.role === 'admin' ? '/admin' : '/chat'}
      replace
    />
  )
}

const App = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomeRedirect />} />

        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />

        <Route element={<ProtectedRoute allowedRoles={['user']} />}>
          <Route path="/chat" element={<ChatPage />} />
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
          <Route path="/admin" element={<AdminPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App