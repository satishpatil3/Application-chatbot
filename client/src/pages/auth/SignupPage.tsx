import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'

import { signupUser } from '../../services/auth.service'
import { useAuth } from '../../hooks/useAuth'
import Loader from '../../components/common/Loader'

const extractAuthError = (err: unknown, fallback: string): string => {
  if (!axios.isAxiosError(err)) {
    return fallback
  }

  const data = err.response?.data as
    | { message?: string; errors?: Record<string, string[]> }
    | undefined

  if (data?.errors) {
    const firstFieldError = Object.values(data.errors).flat()[0]
    if (firstFieldError) return firstFieldError
  }

  return data?.message || fallback
}

const SignupPage = () => {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const { login, isAuthenticated, user, loading } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!loading && isAuthenticated && user) {
      navigate(user.role === 'admin' ? '/admin' : '/chat', { replace: true })
    }
  }, [isAuthenticated, loading, navigate, user])

  if (loading) {
    return <Loader message="Checking your session..." />
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()

    try {
      setError('')
      setSubmitting(true)

      const response = await signupUser({
        name: name.trim(),
        email: email.trim(),
        password,
      })

      login(response.token, response.user)

      navigate('/chat', { replace: true })
    } catch (err) {
      setError(
        extractAuthError(err, 'Unable to create account. Please try again.')
      )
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
          <h1 className="text-2xl font-semibold">Create an account</h1>
          <p className="mt-2 text-sm text-gray-500">
            Join your application knowledge assistant
          </p>
        </div>

        {error && (
          <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        <div>
          <label className="mb-2 block text-sm font-medium">Name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            minLength={2}
            maxLength={50}
            required
            autoComplete="name"
            className="w-full rounded-lg border px-3 py-3 text-sm outline-none focus:border-gray-500"
            placeholder="Enter your name"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">Email</label>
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
          <label className="mb-2 block text-sm font-medium">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
            autoComplete="new-password"
            className="w-full rounded-lg border px-3 py-3 text-sm outline-none focus:border-gray-500"
            placeholder="Create a password (min 8 characters)"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-gray-900 py-3 text-sm text-white hover:bg-gray-700 disabled:opacity-50"
        >
          {submitting ? 'Creating account...' : 'Create account'}
        </button>

        <p className="text-center text-sm text-gray-500">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-gray-900 underline">
            Sign in
          </Link>
        </p>
      </form>
    </div>
  )
}

export default SignupPage
