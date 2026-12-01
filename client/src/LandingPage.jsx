import { Link } from 'react-router-dom'
import TallyHero from './components/landing/TallyHero.jsx'
import './LandingPage.css'

const problems = [
  {
    title: 'Forgetting who paid',
    description: 'Payment records can be hard to track across a busy month.',
  },
  {
    title: 'Forgetting what was taught',
    description: 'Lesson details are easy to lose between tutoring sessions.',
  },
  {
    title: 'Forgetting homework',
    description: 'A quick note helps you remember what each student should do.',
  },
]

const features = [
  {
    title: 'Attendance in one tap',
    description: 'Mark students present or absent for the day.',
  },
  {
    title: 'Lesson and homework notes',
    description: 'Keep a short record of the topic and assigned work.',
  },
  {
    title: 'Fee payments',
    description: 'Record payments against the student who paid.',
  },
  {
    title: 'Monthly due summary',
    description: 'Review fees, payments, and remaining dues for a month.',
  },
]

const steps = [
  'Add your students.',
  'Mark attendance and add lesson notes.',
  'See who owes what each month.',
]

function LandingPage({ user, demoEnabled, demoError, demoLoading, onTryDemo }) {
  return (
    <div className="landing-shell">
      <header className="landing-header">
        <Link className="landing-brand" to="/" aria-label="TuitionTally home">
          <img
            className="brand-logo"
            src="/tuitiontally-logo.jfif"
            alt="TuitionTally logo"
          />
          <span>TuitionTally</span>
        </Link>
        <nav className="landing-header-actions" aria-label="Account">
          {user ? (
            <Link className="landing-button landing-button-primary" to="/app">
              Open app
            </Link>
          ) : (
            <>
              <Link className="landing-login-link" to="/login">
                Login
              </Link>
              <Link
                className="landing-button landing-button-primary"
                to="/register"
              >
                Get started
              </Link>
            </>
          )}
        </nav>
      </header>

      <main>
        <TallyHero
          demoEnabled={demoEnabled}
          demoError={demoError}
          demoLoading={demoLoading}
          onTryDemo={onTryDemo}
          user={user}
        />

        <section
          className="landing-section landing-problem-section"
          aria-labelledby="problem-title"
        >
          <div className="landing-section-heading">
            <p className="landing-eyebrow">The problem</p>
            <h2 id="problem-title">Small details are easy to forget.</h2>
          </div>
          <div className="landing-problem-list">
            {problems.map((problem) => (
              <article className="landing-problem-item" key={problem.title}>
                <h3>{problem.title}</h3>
                <p>{problem.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section
          className="landing-section landing-features-section"
          aria-labelledby="features-title"
        >
          <div className="landing-section-heading">
            <p className="landing-eyebrow">Features</p>
            <h2 id="features-title">The essentials, in one place.</h2>
          </div>
          <div className="landing-feature-grid">
            {features.map((feature, index) => (
              <article
                className={`landing-card landing-feature-card landing-feature-card--${index + 1}`}
                key={feature.title}
              >
                <span className="landing-feature-mark" aria-hidden="true">
                  ✓
                </span>
                <div>
                  <h3>{feature.title}</h3>
                  <p>{feature.description}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section
          className="landing-section landing-steps-section"
          aria-labelledby="steps-title"
        >
          <div className="landing-section-heading">
            <p className="landing-eyebrow">How it works</p>
            <h2 id="steps-title">A simple routine for every lesson.</h2>
          </div>
          <ol className="landing-steps">
            {steps.map((step, index) => (
              <li className="landing-step" key={step}>
                <span className="landing-step-number">{index + 1}</span>
                <p>{step}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-footer-brand-group">
          <Link
            className="landing-footer-brand"
            to="/"
            aria-label="TuitionTally home"
          >
            <img className="brand-logo" src="/tuitiontally-logo.jfif" alt="" />
            <span>TuitionTally</span>
          </Link>
          <span className="landing-footer-credit">
            Built for the RSL Spark2Ship challenge
          </span>
        </div>
        <a
          className="landing-footer-link"
          href="https://github.com/Mabrur30/tuition-tally"
          rel="noreferrer"
          target="_blank"
        >
          GitHub
        </a>
      </footer>
    </div>
  )
}

export default LandingPage
