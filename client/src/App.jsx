import { useCallback, useEffect, useState } from 'react'
import {
  createStudent,
  deleteStudent,
  getStudents,
  updateStudent,
} from './api/students.js'
import AttendancePage from './AttendancePage.jsx'
import PaymentsPage from './PaymentsPage.jsx'
import './App.css'

const EMPTY_STUDENT = {
  name: '',
  class: '',
  monthlyFee: '',
  guardianPhone: '',
}

function App() {
  const [activePage, setActivePage] = useState('students')
  const [apiStatus, setApiStatus] = useState('checking')
  const [students, setStudents] = useState([])
  const [editingStudent, setEditingStudent] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadStudents = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setStudents(await getStudents())
      setApiStatus('connected')
    } catch (requestError) {
      setError(requestError.message)
      setApiStatus('unavailable')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadStudents()
  }, [loadStudents])

  async function handleSave(studentData) {
    setSaving(true)
    setError('')
    setNotice('')
    try {
      if (editingStudent) {
        await updateStudent(editingStudent._id, studentData)
        setNotice('Student details updated.')
      } else {
        await createStudent(studentData)
        setNotice('Student added.')
      }
      setEditingStudent(null)
      await loadStudents()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(student) {
    if (!window.confirm(`Delete ${student.name}? This cannot be undone.`)) {
      return
    }

    setDeletingId(student._id)
    setError('')
    setNotice('')
    try {
      await deleteStudent(student._id)
      setNotice(`${student.name} was deleted.`)
      await loadStudents()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="TuitionTally home">
          <span className="brand-mark">T</span>
          <span>TuitionTally</span>
        </a>
        <nav className="primary-navigation" aria-label="Main navigation">
          <button
            aria-current={activePage === 'students' ? 'page' : undefined}
            className="page-nav-button"
            onClick={() => setActivePage('students')}
            type="button"
          >
            Students
          </button>
          <button
            aria-current={activePage === 'attendance' ? 'page' : undefined}
            className="page-nav-button"
            onClick={() => setActivePage('attendance')}
            type="button"
          >
            Attendance
          </button>
          <button
            aria-current={activePage === 'payments' ? 'page' : undefined}
            className="page-nav-button"
            onClick={() => setActivePage('payments')}
            type="button"
          >
            Payments
          </button>
        </nav>
        <span className={`api-status ${apiStatus}`}>
          <span className="status-dot" />
          {apiStatus === 'checking'
            ? 'Connecting'
            : apiStatus === 'connected'
              ? 'API connected'
              : 'API unavailable'}
        </span>
      </header>

      {activePage === 'attendance' ? (
        <AttendancePage />
      ) : activePage === 'payments' ? (
        <PaymentsPage />
      ) : (
        <section className="students-page" aria-labelledby="page-title">
          <div className="page-heading">
            <div>
              <p className="eyebrow">YOUR TUTORING, IN ONE PLACE</p>
              <h1 id="page-title">Students</h1>
              <p className="intro">
                Keep your student details together and up to date.
              </p>
            </div>
            <span className="student-count">
              {students.length} {students.length === 1 ? 'student' : 'students'}
            </span>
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

          <div className="students-layout">
            <section className="panel form-panel" aria-labelledby="form-title">
              <h2 id="form-title">
                {editingStudent ? 'Edit student' : 'Add a student'}
              </h2>
              <StudentForm
                key={editingStudent?._id ?? 'new-student'}
                student={editingStudent ?? EMPTY_STUDENT}
                isSaving={saving}
                onSave={handleSave}
                onCancel={() => setEditingStudent(null)}
              />
            </section>

            <section className="panel list-panel" aria-labelledby="list-title">
              <div className="list-heading">
                <h2 id="list-title">Your students</h2>
                <button
                  className="refresh-button"
                  type="button"
                  onClick={loadStudents}
                  disabled={loading}
                >
                  Refresh
                </button>
              </div>
              <StudentList
                students={students}
                isLoading={loading}
                deletingId={deletingId}
                onEdit={setEditingStudent}
                onDelete={handleDelete}
              />
            </section>
          </div>
        </section>
      )}

      <footer className="footer">
        <span>Made for tutors, with care.</span>
        <span>TuitionTally · 2026</span>
      </footer>
    </main>
  )
}

function StudentForm({ student, isSaving, onSave, onCancel }) {
  const [formData, setFormData] = useState({
    name: student.name ?? '',
    class: student.class ?? '',
    monthlyFee: student.monthlyFee ?? '',
    guardianPhone: student.guardianPhone ?? '',
  })

  function handleChange(event) {
    const { name, value } = event.target
    setFormData((current) => ({ ...current, [name]: value }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    onSave({ ...formData, monthlyFee: Number(formData.monthlyFee) })
  }

  return (
    <form className="student-form" onSubmit={handleSubmit}>
      <label>
        Student name
        <input
          autoComplete="name"
          maxLength="100"
          name="name"
          onChange={handleChange}
          required
          value={formData.name}
        />
      </label>
      <label>
        Class / grade
        <input
          maxLength="50"
          name="class"
          onChange={handleChange}
          required
          value={formData.class}
        />
      </label>
      <label>
        Monthly fee
        <input
          min="0"
          name="monthlyFee"
          onChange={handleChange}
          required
          step="0.01"
          type="number"
          value={formData.monthlyFee}
        />
      </label>
      <label>
        Guardian phone
        <input
          autoComplete="tel"
          maxLength="25"
          name="guardianPhone"
          onChange={handleChange}
          required
          type="tel"
          value={formData.guardianPhone}
        />
      </label>
      <div className="form-actions">
        <button className="primary-button" disabled={isSaving} type="submit">
          {isSaving ? 'Saving…' : student._id ? 'Save changes' : 'Add student'}
        </button>
        {student._id && (
          <button
            className="secondary-button"
            disabled={isSaving}
            onClick={onCancel}
            type="button"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}

function StudentList({ students, isLoading, deletingId, onEdit, onDelete }) {
  if (isLoading && students.length === 0) {
    return <p className="empty-state">Loading students…</p>
  }

  if (students.length === 0) {
    return (
      <p className="empty-state">
        No students yet. Add your first student using the form.
      </p>
    )
  }

  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Class</th>
            <th scope="col">Monthly fee</th>
            <th scope="col">Guardian phone</th>
            <th scope="col">
              <span className="visually-hidden">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {students.map((student) => (
            <tr key={student._id}>
              <td className="student-name">{student.name}</td>
              <td>{student.class}</td>
              <td>৳{Number(student.monthlyFee).toLocaleString()}</td>
              <td>{student.guardianPhone}</td>
              <td className="row-actions">
                <button
                  className="text-button"
                  onClick={() => onEdit(student)}
                  type="button"
                >
                  Edit
                </button>
                <button
                  className="text-button delete-button"
                  disabled={deletingId === student._id}
                  onClick={() => onDelete(student)}
                  type="button"
                >
                  {deletingId === student._id ? 'Deleting…' : 'Delete'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default App
