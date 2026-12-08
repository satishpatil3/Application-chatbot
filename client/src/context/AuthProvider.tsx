import { useEffect, useState, type ReactNode } from 'react'
import {
  AuthContext,
  type AuthUser,
} from './AuthContext'
import { getCurrentUser } from '../services/auth.service'

interface AuthProviderProps {
  children: ReactNode
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const verifyUser = async () => {
      const token = localStorage.getItem('token')
      const savedUser = localStorage.getItem('user')

      if (!token || !savedUser) {
        setLoading(false)
        return
      }

      try {
        const response = await getCurrentUser()

        const parsedUser = JSON.parse(savedUser) as AuthUser

        if (
          parsedUser.id !== response.user.userId ||
          parsedUser.role !== response.user.role
        ) {
          throw new Error('User session mismatch')
        }

        setUser(parsedUser)
      } catch {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        setUser(null)
      } finally {
        setLoading(false)
      }
    }

    verifyUser()
  }, [])

  const login = (token: string, userData: AuthUser) => {
    localStorage.setItem('token', token)
    localStorage.setItem('user', JSON.stringify(userData))
    setUser(userData)
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setUser(null)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        loading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}