import { useState } from 'react'
import { login, register } from './api/auth.js'
import { setAuthToken } from './api/request.js'
import './AuthPage.css'
import FloatingInput from './components/ui/FloatingInput.jsx'
import { Link } from 'react-router-dom'

function AuthPage({
  initialError,
  mode,
  onAuthenticated,
  onModeChange,
  onToast,
}) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const isRegistering = mode === 'register'

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      const authenticate = isRegistering ? register : login
      const result = await authenticate({ name, email, password })
      setAuthToken(result.token)
      onAuthenticated(result.user)
    } catch (requestError) {
      setError(requestError.message)
      onToast('error', requestError.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  function changeMode(nextMode) {
    setError('')
    onModeChange(nextMode)
  }

  return (
    <section className="auth-page" aria-labelledby="auth-title">
      <div className="auth-card">
        <Link
          aria-label="Return to landing page"
          className="auth-home-button"
          title="Return to landing page"
          to="/"
        >
          ×
        </Link>
        <Link className="auth-card-brand" to="/" aria-label="TuitionTally home">
          <img src="/tuitiontally-logo.jfif" alt="TuitionTally logo" />
          <span>TuitionTally</span>
        </Link>
        <p className="eyebrow">YOUR TUTORING, IN ONE PLACE</p>
        <h1 id="auth-title">
          {isRegistering ? 'Create your account' : 'Welcome back'}
        </h1>
        <p className="intro">
          {isRegistering
            ? 'Register to manage your tutoring records.'
            : 'Sign in to manage your tutoring records.'}
        </p>

        <form className="auth-form" onSubmit={handleSubmit}>
          {isRegistering && (
            <FloatingInput
              autoComplete="name"
              label="Your name"
              maxLength={100}
              onChange={(event) => setName(event.target.value)}
              required
              value={name}
            />
          )}
          <FloatingInput
            autoComplete="email"
            label="Email"
            onChange={(event) => setEmail(event.target.value)}
            required
            type="email"
            value={email}
          />
          <FloatingInput
            autoComplete={isRegistering ? 'new-password' : 'current-password'}
            label="Password"
            minLength={8}
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
          <button
            className="primary-button"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting
              ? 'Please wait…'
              : isRegistering
                ? 'Create account'
                : 'Log in'}
          </button>
        </form>

        {(error || initialError) && (
          <p className="message error-message auth-error" role="alert">
            {error || initialError}
          </p>
        )}

        <p className="auth-switch">
          {isRegistering ? 'Already have an account?' : 'New to TuitionTally?'}{' '}
          <button
            className="text-button"
            onClick={() => changeMode(isRegistering ? 'login' : 'register')}
            type="button"
          >
            {isRegistering ? 'Log in' : 'Register'}
          </button>
        </p>
      </div>
    </section>
  )
}

export default AuthPage
