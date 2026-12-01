import { useCallback, useEffect, useRef, useState } from 'react'
import {
  createPayment,
  deletePayment,
  getStudentPayments,
} from './api/payments.js'
import { getStudents } from './api/students.js'
import './PaymentsPage.css'
import ConfirmDialog from './components/ui/ConfirmDialog.jsx'
import FloatingInput from './components/ui/FloatingInput.jsx'
import LoadingSpinner from './components/ui/LoadingSpinner.jsx'
import formatMoney from './utils/formatMoney.js'
import { Link } from 'react-router-dom'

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

function PaymentsPage({ onToast }) {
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
  const [paymentToDelete, setPaymentToDelete] = useState(null)
  const [deletingPaymentId, setDeletingPaymentId] = useState('')
  const [error, setError] = useState('')
  const paymentFormRef = useRef(null)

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
          onToast('error', requestError.message)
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
  }, [onToast])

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
      onToast('error', requestError.message)
    } finally {
      setPaymentsLoading(false)
    }
  }, [onToast, selectedStudentId])

  useEffect(() => {
    loadPayments()
  }, [loadPayments])

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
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
      onToast('success', 'Payment recorded.')
      await loadPayments()
    } catch (requestError) {
      onToast('error', requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function confirmDeletePayment() {
    if (!paymentToDelete) {
      return
    }

    const payment = paymentToDelete
    setDeletingPaymentId(payment._id)
    setError('')
    try {
      await deletePayment(payment._id)
      setPaymentToDelete(null)
      onToast('success', 'Payment deleted.')
      await loadPayments()
    } catch (requestError) {
      onToast('error', requestError.message)
    } finally {
      setDeletingPaymentId('')
    }
  }

  function focusPaymentForm() {
    paymentFormRef.current?.scrollIntoView({ block: 'center' })
    paymentFormRef.current?.querySelector('select')?.focus()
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

      {studentsLoading ? (
        <LoadingSpinner label="Loading students…" />
      ) : students.length === 0 ? (
        <div className="empty-state">
          <p>
            No students yet. Add your first student before recording payments.
          </p>
          <div className="empty-state-actions">
            <Link className="primary-button" to="/app/students">
              Add a student
            </Link>
          </div>
        </div>
      ) : (
        <div className="payment-layout">
          <section className="panel payment-form-panel" ref={paymentFormRef}>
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
                <FloatingInput
                  label="Amount"
                  min="0.01"
                  onChange={(event) => setAmount(event.target.value)}
                  required
                  step="0.01"
                  type="number"
                  value={amount}
                />
                <FloatingInput
                  label="Payment date"
                  onChange={(event) => setDate(event.target.value)}
                  required
                  type="date"
                  value={date}
                />
              </div>
              <div className="payment-fields">
                <FloatingInput
                  label="Month paid"
                  onChange={(event) => setMonth(event.target.value)}
                  required
                  type="month"
                  value={month}
                />
                <FloatingInput
                  label="Note (optional)"
                  maxLength="500"
                  onChange={(event) => setNote(event.target.value)}
                  value={note}
                />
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
              <LoadingSpinner label="Loading payments…" />
            ) : payments.length === 0 ? (
              <div className="empty-state">
                <p>No payments recorded for this student yet.</p>
                <div className="empty-state-actions">
                  <button
                    className="primary-button"
                    onClick={focusPaymentForm}
                    type="button"
                  >
                    Record a payment
                  </button>
                </div>
              </div>
            ) : (
              <ol className="payment-list">
                {payments.map((payment) => (
                  <li key={payment._id}>
                    <div className="payment-item-heading">
                      <div className="payment-summary">
                        <strong>{formatMoney(payment.amount)}</strong>
                        <span>{formatPaymentDate(payment.date)}</span>
                      </div>
                      <button
                        className="text-button delete-button"
                        disabled={deletingPaymentId === payment._id}
                        onClick={() => setPaymentToDelete(payment)}
                        type="button"
                      >
                        Delete
                      </button>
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
      <ConfirmDialog
        confirmLabel="Delete payment"
        isBusy={Boolean(
          paymentToDelete && deletingPaymentId === paymentToDelete._id,
        )}
        message="Delete this payment? This cannot be undone."
        onCancel={() => setPaymentToDelete(null)}
        onConfirm={confirmDeletePayment}
        open={Boolean(paymentToDelete)}
        title="Delete payment?"
      />
    </section>
  )
}

export default PaymentsPage
