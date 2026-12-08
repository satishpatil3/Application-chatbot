import { createContext } from 'react'

export interface AuthUser {
  id: string
  name: string
  email: string
  role: 'admin' | 'user'
}

export interface AuthContextType {
  user: AuthUser | null
  isAuthenticated: boolean
  loading: boolean
  login: (token: string, user: AuthUser) => void
  logout: () => void
}

export const AuthContext = createContext<AuthContextType | undefined>(
  undefined
)