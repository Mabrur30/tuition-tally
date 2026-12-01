import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import AuthPage from './AuthPage.jsx'
import LandingPage from './LandingPage.jsx'
import {
  createStudent,
  deleteStudent,
  getStudents,
  updateStudent,
} from './api/students.js'
import AttendancePage from './AttendancePage.jsx'
import DuePage from './DuePage.jsx'
import PaymentsPage from './PaymentsPage.jsx'
import { getCurrentUser, login } from './api/auth.js'
import {
  getAuthToken,
  setAuthToken,
  UNAUTHORIZED_EVENT,
} from './api/request.js'
import './App.css'
import ConfirmDialog from './components/ui/ConfirmDialog.jsx'
import FloatingInput from './components/ui/FloatingInput.jsx'
import LoadingSpinner from './components/ui/LoadingSpinner.jsx'
import Toast from './components/ui/Toast.jsx'
import formatMoney from './utils/formatMoney.js'

const EMPTY_STUDENT = {
  name: '',
  class: '',
  monthlyFee: '',
  guardianPhone: '',
}

function getUserInitials(name) {
  return String(name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

function App() {
  const location = useLocation()
  const navigate = useNavigate()
  const activePage = location.pathname.split('/')[2] || 'students'
  const [user, setUser] = useState(null)
  const [authChecking, setAuthChecking] = useState(true)
  const [authError, setAuthError] = useState('')
  const [demoError, setDemoError] = useState('')
  const [demoLoading, setDemoLoading] = useState(false)
  const [students, setStudents] = useState([])
  const [studentSearch, setStudentSearch] = useState('')
  const [editingStudent, setEditingStudent] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [studentToDelete, setStudentToDelete] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)
  const formPanelRef = useRef(null)

  const showToast = useCallback((type, message) => {
    setToast({ type, message })
  }, [])

  const dismissToast = useCallback(() => {
    setToast(null)
  }, [])

  useEffect(() => {
    let isActive = true
    if (!getAuthToken()) {
      setAuthChecking(false)
      return () => {
        isActive = false
      }
    }

    getCurrentUser()
      .then((currentUser) => {
        if (isActive) {
          setUser(currentUser)
        }
      })
      .catch((requestError) => {
        if (isActive && requestError.status !== 401) {
          setAuthError(requestError.message)
          showToast('error', requestError.message)
        }
      })
      .finally(() => {
        if (isActive) {
          setAuthChecking(false)
        }
      })

    return () => {
      isActive = false
    }
  }, [showToast])

  useEffect(() => {
    function handleUnauthorized() {
      setUser(null)
      setAuthError('')
      navigate('/login', { replace: true })
    }

    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)
    return () => {
      window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)
    }
  }, [navigate])

  const loadStudents = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setStudents(await getStudents())
    } catch (requestError) {
      setError(requestError.message)
      showToast('error', requestError.message)
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    if (user) {
      loadStudents()
    }
  }, [loadStudents, user])

  function handleAuthenticated(authenticatedUser) {
    setUser(authenticatedUser)
    setAuthError('')
    navigate('/app/students', { replace: true })
  }

  function handleLogout() {
    setAuthToken(null)
    setUser(null)
    setStudents([])
    setEditingStudent(null)
    navigate('/', { replace: true })
  }

  async function handleTryDemo() {
    const email = import.meta.env.VITE_DEMO_EMAIL
    const password = import.meta.env.VITE_DEMO_PASSWORD
    setDemoError('')
    setDemoLoading(true)
    try {
      if (!email || !password) {
        throw new Error('Demo sign-in is not configured.')
      }
      const result = await login({ email, password })
      setAuthToken(result.token)
      handleAuthenticated(result.user)
    } catch (requestError) {
      setDemoError(requestError.message)
      showToast('error', requestError.message)
    } finally {
      setDemoLoading(false)
    }
  }

  if (authChecking) {
    return (
      <main className="app-shell">
        <LoadingSpinner label="Checking your session…" />
      </main>
    )
  }

  const isAuthPath =
    location.pathname === '/login' || location.pathname === '/register'
  const isAppPath =
    location.pathname === '/app' || location.pathname.startsWith('/app/')

  if (!user) {
    if (location.pathname === '/') {
      return (
        <>
          <LandingPage
            demoEnabled={import.meta.env.VITE_DEMO_MODE === 'true'}
            demoError={demoError}
            demoLoading={demoLoading}
            onTryDemo={handleTryDemo}
          />
          <Toast onClose={dismissToast} toast={toast} />
        </>
      )
    }

    if (!isAuthPath) {
      return <Navigate replace to="/login" />
    }

    return (
      <main className="app-shell">
        <AuthPage
          initialError={authError}
          mode={location.pathname === '/register' ? 'register' : 'login'}
          onAuthenticated={handleAuthenticated}
          onToast={showToast}
          onModeChange={(mode) =>
            navigate(mode === 'register' ? '/register' : '/login')
          }
        />
        <Toast onClose={dismissToast} toast={toast} />
        <footer className="footer">
          <span>Made for tutors, with care.</span>
          <span>TuitionTally · 2026</span>
        </footer>
      </main>
    )
  }

  if (location.pathname === '/') {
    return <LandingPage user={user} />
  }

  if (isAuthPath) {
    return <Navigate replace to="/app/students" />
  }

  if (location.pathname === '/app') {
    return <Navigate replace to="/app/students" />
  }

  if (
    !isAppPath ||
    !['students', 'attendance', 'payments', 'due'].includes(activePage)
  ) {
    return <Navigate replace to="/" />
  }

  async function handleSave(studentData) {
    setSaving(true)
    setError('')
    try {
      if (editingStudent) {
        await updateStudent(editingStudent._id, studentData)
        showToast('success', 'Student details updated.')
      } else {
        await createStudent(studentData)
        showToast('success', 'Student added.')
      }
      setEditingStudent(null)
      await loadStudents()
    } catch (requestError) {
      showToast('error', requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function confirmDeleteStudent() {
    if (!studentToDelete) {
      return
    }

    const student = studentToDelete
    setDeletingId(student._id)
    try {
      await deleteStudent(student._id)
      setStudentToDelete(null)
      showToast('success', `${student.name} was deleted.`)
      await loadStudents()
    } catch (requestError) {
      showToast('error', requestError.message)
    } finally {
      setDeletingId(null)
    }
  }

  function focusStudentForm() {
    formPanelRef.current?.scrollIntoView({ block: 'center' })
    formPanelRef.current?.querySelector('.student-form input')?.focus()
  }

  const filteredStudents = students.filter((student) =>
    String(student.name ?? '')
      .toLowerCase()
      .includes(studentSearch.trim().toLowerCase()),
  )

  return (
    <main
      className={`app-shell${activePage === 'attendance' ? ' attendance-shell' : ''}`}
    >
      <header className="topbar">
        <Link className="brand" to="/" aria-label="TuitionTally home">
          <img
            className="brand-logo"
            src="/tuitiontally-logo.jfif"
            alt="TuitionTally logo"
          />
          <span>TuitionTally</span>
        </Link>
        <nav className="primary-navigation" aria-label="Main navigation">
          <button
            aria-current={activePage === 'students' ? 'page' : undefined}
            className="page-nav-button"
            onClick={() => navigate('/app/students')}
            type="button"
          >
            Students
          </button>
          <button
            aria-current={activePage === 'attendance' ? 'page' : undefined}
            className="page-nav-button"
            onClick={() => navigate('/app/attendance')}
            type="button"
          >
            Attendance
          </button>
          <button
            aria-current={activePage === 'payments' ? 'page' : undefined}
            className="page-nav-button"
            onClick={() => navigate('/app/payments')}
            type="button"
          >
            Payments
          </button>
          <button
            aria-current={activePage === 'due' ? 'page' : undefined}
            className="page-nav-button"
            onClick={() => navigate('/app/due')}
            type="button"
          >
            Due
          </button>
        </nav>
        <div className="topbar-actions">
          <div className="account-actions">
            {activePage === 'attendance' && (
              <span className="account-avatar" aria-hidden="true">
                {getUserInitials(user.name)}
              </span>
            )}
            <span className="account-name">{user.name}</span>
            <button
              className="logout-button"
              onClick={handleLogout}
              type="button"
            >
              Log out
            </button>
          </div>
        </div>
      </header>

      {activePage === 'attendance' ? (
        <AttendancePage onToast={showToast} />
      ) : activePage === 'payments' ? (
        <PaymentsPage onToast={showToast} />
      ) : activePage === 'due' ? (
        <DuePage onToast={showToast} />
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
          <div className="students-layout">
            <section
              className="panel form-panel"
              aria-labelledby="form-title"
              ref={formPanelRef}
            >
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
              <div className="list-heading students-list-heading">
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
              {students.length > 0 && (
                <div className="student-search">
                  <FloatingInput
                    label="Search students by name"
                    onChange={(event) => setStudentSearch(event.target.value)}
                    type="search"
                    value={studentSearch}
                  />
                </div>
              )}
              <StudentList
                students={filteredStudents}
                totalStudents={students.length}
                hasSearch={Boolean(studentSearch.trim())}
                onClearSearch={() => setStudentSearch('')}
                onEmptyAdd={focusStudentForm}
                isLoading={loading}
                deletingId={deletingId}
                onEdit={setEditingStudent}
                onDelete={setStudentToDelete}
              />
            </section>
          </div>
        </section>
      )}

      <ConfirmDialog
        confirmLabel="Delete student"
        isBusy={Boolean(studentToDelete && deletingId === studentToDelete._id)}
        message={`Delete ${studentToDelete?.name ?? 'this student'}? This cannot be undone.`}
        onCancel={() => setStudentToDelete(null)}
        onConfirm={confirmDeleteStudent}
        open={Boolean(studentToDelete)}
        title="Delete student?"
      />
      <Toast onClose={dismissToast} toast={toast} />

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
      <FloatingInput
        autoComplete="name"
        label="Student name"
        maxLength="100"
        name="name"
        onChange={handleChange}
        required
        value={formData.name}
      />
      <FloatingInput
        label="Class / grade"
        maxLength="50"
        name="class"
        onChange={handleChange}
        required
        value={formData.class}
      />
      <FloatingInput
        label="Monthly fee"
        min="0"
        name="monthlyFee"
        onChange={handleChange}
        required
        step="0.01"
        type="number"
        value={formData.monthlyFee}
      />
      <FloatingInput
        autoComplete="tel"
        label="Guardian phone"
        maxLength="25"
        name="guardianPhone"
        onChange={handleChange}
        required
        type="tel"
        value={formData.guardianPhone}
      />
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

function StudentList({
  students,
  totalStudents,
  hasSearch,
  onClearSearch,
  onEmptyAdd,
  isLoading,
  deletingId,
  onEdit,
  onDelete,
}) {
  if (isLoading && students.length === 0) {
    return <LoadingSpinner label="Loading students…" />
  }

  if (students.length === 0) {
    return (
      <div className="empty-state">
        <p>
          {totalStudents > 0 && hasSearch
            ? 'No students match that name.'
            : 'No students yet. Add your first student.'}
        </p>
        <div className="empty-state-actions">
          {totalStudents > 0 && hasSearch ? (
            <button
              className="secondary-button"
              onClick={onClearSearch}
              type="button"
            >
              Clear search
            </button>
          ) : (
            <button
              className="primary-button"
              onClick={onEmptyAdd}
              type="button"
            >
              Add your first student
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <>
      {isLoading && <LoadingSpinner label="Refreshing students…" />}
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
                <td>{formatMoney(student.monthlyFee)}</td>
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
    </>
  )
}

export default App
