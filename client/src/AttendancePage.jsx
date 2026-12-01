import { useCallback, useEffect, useState } from 'react'
import {
  getAttendanceForDate,
  getStudentAttendance,
  markAttendance,
} from './api/attendance.js'
import { getStudents } from './api/students.js'
import './AttendancePage.css'
import LoadingSpinner from './components/ui/LoadingSpinner.jsx'
import FloatingInput from './components/ui/FloatingInput.jsx'
import { Link } from 'react-router-dom'

function getTodayDate() {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getAttendanceStudentId(attendance) {
  if (typeof attendance.student === 'string') {
    return attendance.student
  }
  return attendance.student?._id ?? attendance.student?.toString()
}

function getDayString(value) {
  return typeof value === 'string' ? value.slice(0, 10) : ''
}

function formatDay(value) {
  const day = getDayString(value)
  if (!day) {
    return 'Unknown date'
  }
  return new Date(`${day}T00:00:00`).toLocaleDateString()
}

function AttendancePage({ onToast }) {
  const [date, setDate] = useState(getTodayDate)
  const [students, setStudents] = useState([])
  const [dailyRecords, setDailyRecords] = useState({})
  const [historyByStudent, setHistoryByStudent] = useState({})
  const [loading, setLoading] = useState(true)
  const [savingStudentId, setSavingStudentId] = useState('')
  const [error, setError] = useState('')

  const loadAttendance = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [loadedStudents, dailyAttendance] = await Promise.all([
        getStudents(),
        getAttendanceForDate(date),
      ])
      const histories = await Promise.all(
        loadedStudents.map(async (student) => [
          student._id,
          await getStudentAttendance(student._id),
        ]),
      )

      setStudents(loadedStudents)
      setDailyRecords(
        Object.fromEntries(
          dailyAttendance.map((record) => [
            getAttendanceStudentId(record),
            record,
          ]),
        ),
      )
      setHistoryByStudent(Object.fromEntries(histories))
    } catch (requestError) {
      setError(requestError.message)
      onToast('error', requestError.message)
    } finally {
      setLoading(false)
    }
  }, [date, onToast])

  useEffect(() => {
    loadAttendance()
  }, [loadAttendance])

  function applyAttendanceRecord(record) {
    const studentId = getAttendanceStudentId(record)
    setDailyRecords((current) => ({ ...current, [studentId]: record }))
    setHistoryByStudent((current) => {
      const existing = current[studentId] ?? []
      const updatedHistory = existing.filter(
        (entry) => getDayString(entry.date) !== date,
      )
      return {
        ...current,
        [studentId]: [record, ...updatedHistory].sort(
          (left, right) =>
            new Date(right.date).getTime() - new Date(left.date).getTime(),
        ),
      }
    })
  }

  async function saveAttendance(studentId, present, notes = {}) {
    const existing = dailyRecords[studentId]
    setSavingStudentId(studentId)
    setError('')
    try {
      const record = await markAttendance({
        studentId,
        date,
        present,
        topic: present ? (notes.topic ?? existing?.topic ?? '') : '',
        homework: present ? (notes.homework ?? existing?.homework ?? '') : '',
      })
      applyAttendanceRecord(record)
      onToast('success', present ? 'Attendance saved.' : 'Marked absent.')
    } catch (requestError) {
      setError(requestError.message)
      onToast('error', requestError.message)
    } finally {
      setSavingStudentId('')
    }
  }

  return (
    <section
      className="attendance-page students-page"
      aria-labelledby="page-title"
    >
      <div className="page-heading attendance-heading">
        <div>
          <p className="eyebrow">DAILY CLASS RECORD</p>
          <h1 id="page-title">Attendance</h1>
          <p className="intro">
            Mark each student and keep lesson notes together.
          </p>
        </div>
        <div className="attendance-date">
          <FloatingInput
            label="Date"
            onChange={(event) => setDate(event.target.value)}
            type="date"
            value={date}
          />
        </div>
      </div>

      {error && (
        <p className="message error-message" role="alert">
          {error}
        </p>
      )}
      {loading ? (
        <LoadingSpinner label="Loading attendance…" />
      ) : students.length === 0 ? (
        <div className="empty-state">
          <p>
            No students yet. Add your first student before marking attendance.
          </p>
          <div className="empty-state-actions">
            <Link className="primary-button" to="/app/students">
              Add a student
            </Link>
          </div>
        </div>
      ) : (
        <div className="attendance-list">
          {students.map((student) => (
            <StudentAttendanceCard
              key={student._id}
              date={date}
              history={historyByStudent[student._id] ?? []}
              isSaving={savingStudentId === student._id}
              onMark={(present) => saveAttendance(student._id, present)}
              onSaveNotes={(notes) => saveAttendance(student._id, true, notes)}
              record={dailyRecords[student._id]}
              student={student}
            />
          ))}
        </div>
      )}
    </section>
  )
}

function StudentAttendanceCard({
  date,
  history,
  isSaving,
  onMark,
  onSaveNotes,
  record,
  student,
}) {
  const [topic, setTopic] = useState(record?.topic ?? '')
  const [homework, setHomework] = useState(record?.homework ?? '')
  const lessons = history.filter((entry) => entry.present).slice(0, 5)

  useEffect(() => {
    setTopic(record?.topic ?? '')
    setHomework(record?.homework ?? '')
  }, [date, record?.topic, record?.homework])

  return (
    <article className="attendance-card">
      <div className="attendance-student">
        <div>
          <h2>{student.name}</h2>
          <p>{student.class}</p>
        </div>
        <span
          className={`attendance-status ${
            record ? (record.present ? 'present' : 'absent') : 'unmarked'
          }`}
        >
          {record ? (record.present ? 'Present' : 'Absent') : 'Not marked'}
        </span>
      </div>

      <div className="attendance-actions">
        <button
          className={`attendance-choice present-choice ${
            record?.present ? 'selected' : ''
          }`}
          disabled={isSaving}
          onClick={() => onMark(true)}
          type="button"
        >
          {isSaving ? 'Saving…' : 'Present'}
        </button>
        <button
          className={`attendance-choice absent-choice ${
            record && !record.present ? 'selected' : ''
          }`}
          disabled={isSaving}
          onClick={() => onMark(false)}
          type="button"
        >
          {isSaving ? 'Saving…' : 'Absent'}
        </button>
      </div>

      {record?.present && (
        <div className="lesson-editor">
          <FloatingInput
            label="Topic taught"
            maxLength="500"
            onChange={(event) => setTopic(event.target.value)}
            value={topic}
          />
          <label>
            Homework given
            <textarea
              maxLength="500"
              onChange={(event) => setHomework(event.target.value)}
              placeholder="What should they practice?"
              rows="2"
              value={homework}
            />
          </label>
          <button
            className="save-lesson-button"
            disabled={isSaving}
            onClick={() => onSaveNotes({ topic, homework })}
            type="button"
          >
            {isSaving ? 'Saving…' : 'Save lesson'}
          </button>
        </div>
      )}

      <div className="lesson-history">
        <h3>Last 5 lessons</h3>
        {lessons.length === 0 ? (
          <p className="history-empty">No lessons recorded yet.</p>
        ) : (
          <ol>
            {lessons.map((lesson) => (
              <li
                key={`${getDayString(lesson.date)}-${lesson._id ?? 'lesson'}`}
              >
                <time dateTime={getDayString(lesson.date)}>
                  {formatDay(lesson.date)}
                </time>
                <p>{lesson.topic || 'Lesson recorded'}</p>
                {lesson.homework && <small>Homework: {lesson.homework}</small>}
              </li>
            ))}
          </ol>
        )}
      </div>
    </article>
  )
}

export default AttendancePage
