import { useState, type FormEvent , useEffect} from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'

import { loginUser } from '../../services/auth.service'
import { useAuth } from '../../hooks/useAuth'
import Loader from '../../components/common/Loader'

const LoginPage = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const { login, isAuthenticated, user, loading } = useAuth()
  const navigate = useNavigate()

  if (loading) {
    return <Loader message="Checking your session..." />
  }

  if (isAuthenticated && user) {
    return (
      <NavigateToDashboard role={user.role} />
    )
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()

    try {
      setError('')
      setSubmitting(true)

      const response = await loginUser({
        email: email.trim(),
        password,
      })

      login(response.token, response.user)

      if (response.user.role === 'admin') {
        navigate('/admin', { replace: true })
      } else {
        navigate('/chat', { replace: true })
      }
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const data = err.response?.data as
          | { message?: string; errors?: Record<string, string[]> }
          | undefined
        const fieldError = data?.errors
          ? Object.values(data.errors).flat()[0]
          : undefined
        setError(
          fieldError || data?.message || 'Unable to login. Please try again.'
        )
      } else {
        setError('Something went wrong. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md space-y-5 rounded-xl border bg-white p-8"
      >
        <div className="text-center">
          <h1 className="text-2xl font-semibold">Welcome back</h1>
          <p className="mt-2 text-sm text-gray-500">
            Sign in to your knowledge assistant
          </p>
        </div>

        {error && (
          <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        <div>
          <label className="mb-2 block text-sm font-medium">
            Email
          </label>

          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            className="w-full rounded-lg border px-3 py-3 text-sm outline-none focus:border-gray-500"
            placeholder="Enter your email"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">
            Password
          </label>

          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
            className="w-full rounded-lg border px-3 py-3 text-sm outline-none focus:border-gray-500"
            placeholder="Enter your password"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-gray-900 py-3 text-sm text-white hover:bg-gray-700 disabled:opacity-50"
        >
          {submitting ? 'Signing in...' : 'Sign in'}
        </button>

        <p className="text-center text-sm text-gray-500">
          Don't have an account?{' '}
          <Link
            to="/signup"
            className="font-medium text-gray-900 underline"
          >
            Sign up
          </Link>
        </p>
      </form>
    </div>
  )
}

const NavigateToDashboard = ({ role }: { role: 'admin' | 'user' }) => {
  const navigate = useNavigate()

  useEffect(() => {
    navigate(role === 'admin' ? '/admin' : '/chat', { replace: true })
  }, [navigate, role])

  return <Loader message="Redirecting..." />
}

export default LoginPage