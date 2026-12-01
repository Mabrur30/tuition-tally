import { useCallback, useEffect, useState } from 'react'
import { getMonthlyDue } from './api/due.js'
import './DuePage.css'
import LoadingSpinner from './components/ui/LoadingSpinner.jsx'
import FloatingInput from './components/ui/FloatingInput.jsx'
import formatMoney from './utils/formatMoney.js'
import { Link } from 'react-router-dom'

const statusFilters = [
  { value: 'all', label: 'All' },
  { value: 'unpaid', label: 'Unpaid' },
  { value: 'partial', label: 'Partial' },
  { value: 'paid', label: 'Paid' },
]

function getCurrentMonth() {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  return `${year}-${month}`
}

function DuePage({ onToast }) {
  const [month, setMonth] = useState(getCurrentMonth)
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const loadDue = useCallback(async () => {
    setLoading(true)
    setError('')
    setSummary(null)
    try {
      setSummary(await getMonthlyDue(month))
    } catch (requestError) {
      setError(requestError.message)
      onToast('error', requestError.message)
    } finally {
      setLoading(false)
    }
  }, [month, onToast])

  useEffect(() => {
    loadDue()
  }, [loadDue])

  const students = [...(summary?.students ?? [])].sort(
    (left, right) => right.due - left.due,
  )
  const filteredStudents =
    statusFilter === 'all'
      ? students
      : students.filter((student) => student.status === statusFilter)

  return (
    <section className="due-page students-page" aria-labelledby="page-title">
      <div className="page-heading due-heading">
        <div>
          <p className="eyebrow">MONTHLY FEE SUMMARY</p>
          <h1 id="page-title">Monthly due</h1>
          <p className="intro">See what has been collected and what remains.</p>
        </div>
        <div className="due-month-picker">
          <FloatingInput
            label="Month"
            onChange={(event) => {
              if (event.target.value) {
                setMonth(event.target.value)
              }
            }}
            required
            type="month"
            value={month}
          />
        </div>
      </div>

      {error && (
        <p className="message error-message" role="alert">
          {error}
        </p>
      )}

      <div className="due-summary">
        <div className="due-summary-card collected-card">
          <span>Collected</span>
          <strong>{summary ? formatMoney(summary.totalCollected) : '—'}</strong>
        </div>
        <div className="due-summary-card outstanding-card">
          <span>Still due</span>
          <strong>{summary ? formatMoney(summary.totalDue) : '—'}</strong>
        </div>
      </div>

      <section
        className="panel due-table-panel"
        aria-labelledby="due-list-title"
      >
        <div className="list-heading">
          <h2 id="due-list-title">Student dues</h2>
          <button
            className="refresh-button"
            disabled={loading}
            onClick={loadDue}
            type="button"
          >
            Refresh
          </button>
        </div>
        <div
          aria-label="Filter students by status"
          className="due-filter-chips"
          role="group"
        >
          {statusFilters.map((filter) => (
            <button
              aria-pressed={statusFilter === filter.value}
              className={`due-filter-chip ${
                statusFilter === filter.value ? 'active' : ''
              }`}
              key={filter.value}
              onClick={() => setStatusFilter(filter.value)}
              type="button"
            >
              {filter.label}
            </button>
          ))}
        </div>
        <div className="table-scroll due-table-scroll">
          <table className="due-table">
            <thead>
              <tr>
                <th scope="col">Student</th>
                <th scope="col">Fee</th>
                <th scope="col">Paid</th>
                <th scope="col">Due</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td className="due-table-message" colSpan="5">
                    <LoadingSpinner label="Loading summary…" />
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td className="due-table-message" colSpan="5">
                    <p>No students to summarize for this month.</p>
                    <Link className="primary-button" to="/app/students">
                      Add your first student
                    </Link>
                  </td>
                </tr>
              ) : filteredStudents.length === 0 ? (
                <tr>
                  <td className="due-table-message" colSpan="5">
                    <p>No {statusFilter} students for this month.</p>
                    <button
                      className="secondary-button"
                      onClick={() => setStatusFilter('all')}
                      type="button"
                    >
                      Show all students
                    </button>
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student) => (
                  <tr key={student.id}>
                    <td>
                      <span className="due-student-name">{student.name}</span>
                      <small className="due-student-class">
                        {student.class}
                      </small>
                    </td>
                    <td>{formatMoney(student.monthlyFee)}</td>
                    <td>{formatMoney(student.paid)}</td>
                    <td className="due-amount">{formatMoney(student.due)}</td>
                    <td>
                      <span className={`due-status ${student.status}`}>
                        {student.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  )
}

export default DuePage
