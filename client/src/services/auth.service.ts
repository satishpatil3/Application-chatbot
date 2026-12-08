import api from './api'
import type { AuthUser } from '../context/AuthContext'

interface AuthResponse {
  success: boolean
  message: string
  token: string
  user: AuthUser
}

interface LoginData {
  email: string
  password: string
}

interface SignupData {
  name: string
  email: string
  password: string
}

interface CurrentUserResponse {
  success: boolean
  message: string
  user: {
    userId: string
    role: 'admin' | 'user'
  }
}

export const loginUser = async (credentials: LoginData) => {
  const response = await api.post<AuthResponse>(
    '/auth/login',
    credentials
  )

  return response.data
}

export const signupUser = async (userData: SignupData) => {
  const response = await api.post<AuthResponse>(
    '/auth/signup',
    userData
  )

  return response.data
}

export const getCurrentUser = async () => {
  const response = await api.get<CurrentUserResponse>(
    '/auth/me'
  )

  return response.data
}