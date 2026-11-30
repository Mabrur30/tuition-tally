import { useEffect, useState } from 'react'
import './App.css'

function App() {
  const [apiStatus, setApiStatus] = useState('checking')

  useEffect(() => {
    fetch('/api/health')
      .then((response) => {
        if (!response.ok) {
          throw new Error('API health check failed')
        }
        return response.json()
      })
      .then(() => setApiStatus('connected'))
      .catch(() => setApiStatus('unavailable'))
  }, [])

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="TuitionTally home">
          <span className="brand-mark">T</span>
          <span>TuitionTally</span>
        </a>
        <span className={`api-status ${apiStatus}`}>
          <span className="status-dot" />
          {apiStatus === 'checking'
            ? 'Connecting'
            : apiStatus === 'connected'
              ? 'API connected'
              : 'API unavailable'}
        </span>
      </header>

      <section className="welcome">
        <p className="eyebrow">YOUR TUTORING, IN ONE PLACE</p>
        <h1>Less admin.<br />More teaching.</h1>
        <p className="intro">
          Keep student details, lesson notes, attendance, and monthly fees
          organized in one simple workspace.
        </p>
        <div className="setup-note">
          <span className="setup-icon" aria-hidden="true">✓</span>
          <p>
            Your workspace is set up. Student, attendance, and payment
            features are ready for the next build steps.
          </p>
        </div>
      </section>

      <footer className="footer">
        <span>Made for tutors, with care.</span>
        <span>TuitionTally · 2026</span>
      </footer>
    </main>
  )
}

export default App
