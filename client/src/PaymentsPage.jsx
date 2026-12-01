import { useCallback, useEffect, useState } from 'react'
import { createPayment, getStudentPayments } from './api/payments.js'
import { getStudents } from './api/students.js'
import './PaymentsPage.css'

function getTodayDate() {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getCurrentMonth() {
  return getTodayDate().slice(0, 7)
}

function formatPaymentDate(value) {
  const date = typeof value === 'string' ? value.slice(0, 10) : ''
  return date
    ? new Date(`${date}T00:00:00`).toLocaleDateString()
    : 'Unknown date'
}

function PaymentsPage() {
  const [students, setStudents] = useState([])
  const [selectedStudentId, setSelectedStudentId] = useState('')
  const [payments, setPayments] = useState([])
  const [date, setDate] = useState(getTodayDate)
  const [month, setMonth] = useState(getCurrentMonth)
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [studentsLoading, setStudentsLoading] = useState(true)
  const [paymentsLoading, setPaymentsLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true

    async function loadStudents() {
      setStudentsLoading(true)
      try {
        const result = await getStudents()
        if (active) {
          setStudents(result)
          setSelectedStudentId((current) => current || result[0]?._id || '')
        }
      } catch (requestError) {
        if (active) {
          setError(requestError.message)
        }
      } finally {
        if (active) {
          setStudentsLoading(false)
        }
      }
    }

    loadStudents()
    return () => {
      active = false
    }
  }, [])

  const loadPayments = useCallback(async () => {
    if (!selectedStudentId) {
      setPayments([])
      return
    }

    setPaymentsLoading(true)
    setError('')
    try {
      setPayments(await getStudentPayments(selectedStudentId))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setPaymentsLoading(false)
    }
  }, [selectedStudentId])

  useEffect(() => {
    loadPayments()
  }, [loadPayments])

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      await createPayment({
        studentId: selectedStudentId,
        amount: Number(amount),
        date,
        month,
        note,
      })
      setAmount('')
      setNote('')
      setNotice('Payment recorded.')
      await loadPayments()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  const selectedStudent = students.find(
    (student) => student._id === selectedStudentId,
  )

  return (
    <section
      className="payments-page students-page"
      aria-labelledby="page-title"
    >
      <div className="page-heading">
        <div>
          <p className="eyebrow">KEEP FEES UP TO DATE</p>
          <h1 id="page-title">Payments</h1>
          <p className="intro">
            Record a payment and review a student’s history.
          </p>
        </div>
      </div>

      {error && (
        <p className="message error-message" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="message success-message" role="status">
          {notice}
        </p>
      )}

      {studentsLoading ? (
        <p className="empty-state">Loading students…</p>
      ) : students.length === 0 ? (
        <p className="empty-state">Add a student before recording payments.</p>
      ) : (
        <div className="payment-layout">
          <section className="panel payment-form-panel">
            <h2>Record a payment</h2>
            <form className="payment-form" onSubmit={handleSubmit}>
              <label>
                Student
                <select
                  onChange={(event) => setSelectedStudentId(event.target.value)}
                  required
                  value={selectedStudentId}
                >
                  {students.map((student) => (
                    <option key={student._id} value={student._id}>
                      {student.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="payment-fields">
                <label>
                  Amount
                  <input
                    min="0.01"
                    onChange={(event) => setAmount(event.target.value)}
                    required
                    step="0.01"
                    type="number"
                    value={amount}
                  />
                </label>
                <label>
                  Payment date
                  <input
                    onChange={(event) => setDate(event.target.value)}
                    required
                    type="date"
                    value={date}
                  />
                </label>
              </div>
              <div className="payment-fields">
                <label>
                  Month paid
                  <input
                    onChange={(event) => setMonth(event.target.value)}
                    required
                    type="month"
                    value={month}
                  />
                </label>
                <label>
                  Note (optional)
                  <input
                    maxLength="500"
                    onChange={(event) => setNote(event.target.value)}
                    value={note}
                  />
                </label>
              </div>
              <button
                className="primary-button"
                disabled={saving || !selectedStudentId}
                type="submit"
              >
                {saving ? 'Saving…' : 'Save payment'}
              </button>
            </form>
          </section>

          <section className="panel payment-list-panel">
            <div className="list-heading">
              <h2>
                {selectedStudent
                  ? `Payments for ${selectedStudent.name}`
                  : 'Payment history'}
              </h2>
              <button
                className="refresh-button"
                disabled={paymentsLoading}
                onClick={loadPayments}
                type="button"
              >
                Refresh
              </button>
            </div>
            {paymentsLoading ? (
              <p className="empty-state">Loading payments…</p>
            ) : payments.length === 0 ? (
              <p className="empty-state">
                No payments recorded for this student.
              </p>
            ) : (
              <ol className="payment-list">
                {payments.map((payment) => (
                  <li key={payment._id}>
                    <div className="payment-summary">
                      <strong>
                        ৳{Number(payment.amount).toLocaleString()}
                      </strong>
                      <span>{formatPaymentDate(payment.date)}</span>
                    </div>
                    <p className="payment-month">For {payment.month}</p>
                    {payment.note && (
                      <p className="payment-note">{payment.note}</p>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      )}
    </section>
  )
}

export default PaymentsPage
