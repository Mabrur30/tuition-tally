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

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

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

function formatLongDay(value) {
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

function getDateKey(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function AttendancePage({ onToast }) {
  const [date, setDate] = useState(getTodayDate)
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const today = new Date()
    return new Date(today.getFullYear(), today.getMonth(), 1)
  })
  const [reportStudentId, setReportStudentId] = useState('')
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

  const reportStudent =
    students.find((student) => student._id === reportStudentId) ?? students[0]

  function handleDateChange(nextDate) {
    setDate(nextDate)
    if (!nextDate) {
      return
    }
    const [year, month] = nextDate.split('-').map(Number)
    setCalendarMonth(new Date(year, month - 1, 1))
  }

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
            onChange={(event) => handleDateChange(event.target.value)}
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
        <>
          {reportStudent && (
            <AttendanceCalendar
              history={historyByStudent[reportStudent._id] ?? []}
              month={calendarMonth}
              onMonthChange={(amount) =>
                setCalendarMonth(
                  (current) =>
                    new Date(
                      current.getFullYear(),
                      current.getMonth() + amount,
                      1,
                    ),
                )
              }
              onSelectDate={handleDateChange}
              onSelectStudent={setReportStudentId}
              selectedDate={date}
              student={reportStudent}
              students={students}
            />
          )}
          <div className="attendance-list">
            {students.map((student) => (
              <StudentAttendanceCard
                key={student._id}
                date={date}
                history={historyByStudent[student._id] ?? []}
                isSaving={savingStudentId === student._id}
                onMark={(present) => saveAttendance(student._id, present)}
                onSaveNotes={(notes) =>
                  saveAttendance(student._id, true, notes)
                }
                record={dailyRecords[student._id]}
                student={student}
              />
            ))}
          </div>
        </>
      )}
    </section>
  )
}

function AttendanceCalendar({
  history,
  month,
  onMonthChange,
  onSelectDate,
  onSelectStudent,
  selectedDate,
  student,
  students,
}) {
  const year = month.getFullYear()
  const monthIndex = month.getMonth()
  const monthKey = `${year}-${String(monthIndex + 1).padStart(2, '0')}`
  const monthTitle = month.toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  })
  const recordsByDate = Object.fromEntries(
    history
      .filter((record) => getDayString(record.date).startsWith(`${monthKey}-`))
      .map((record) => [getDayString(record.date), record]),
  )
  const records = Object.values(recordsByDate)
  const presentDays = records.filter((record) => record.present).length
  const absentDays = records.filter((record) => !record.present).length
  const firstWeekday = new Date(year, monthIndex, 1).getDay()
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7

  return (
    <section
      className="attendance-report"
      aria-labelledby="attendance-report-title"
    >
      <div className="attendance-report-heading">
        <div>
          <p className="eyebrow">MONTHLY REPORT</p>
          <h2 id="attendance-report-title">Attendance calendar</h2>
        </div>
        <label className="attendance-report-student">
          <span>Student</span>
          <select
            onChange={(event) => onSelectStudent(event.target.value)}
            value={student._id}
          >
            {students.map((item) => (
              <option key={item._id} value={item._id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="attendance-report-summary" aria-live="polite">
        <div className="attendance-report-stat attendance-report-stat-present">
          <span>Present</span>
          <strong>{presentDays}</strong>
        </div>
        <div className="attendance-report-stat attendance-report-stat-absent">
          <span>Absent</span>
          <strong>{absentDays}</strong>
        </div>
        <div className="attendance-report-stat">
          <span>Recorded days</span>
          <strong>{records.length}</strong>
        </div>
      </div>

      <div className="attendance-calendar-heading">
        <button
          aria-label="Previous month"
          className="attendance-calendar-nav"
          onClick={() => onMonthChange(-1)}
          type="button"
        >
          <span aria-hidden="true">‹</span>
        </button>
        <h3>{monthTitle}</h3>
        <button
          aria-label="Next month"
          className="attendance-calendar-nav"
          onClick={() => onMonthChange(1)}
          type="button"
        >
          <span aria-hidden="true">›</span>
        </button>
      </div>

      <div
        className="attendance-calendar"
        role="group"
        aria-label={`${student.name} attendance for ${monthTitle}`}
      >
        <div className="attendance-calendar-weekdays" aria-hidden="true">
          {WEEKDAYS.map((weekday) => (
            <span key={weekday}>{weekday}</span>
          ))}
        </div>
        <div className="attendance-calendar-days">
          {Array.from({ length: cellCount }, (_, index) => {
            const day = index - firstWeekday + 1
            if (day < 1 || day > daysInMonth) {
              return (
                <span
                  aria-hidden="true"
                  className="attendance-calendar-empty"
                  key={`empty-${index}`}
                />
              )
            }

            const dayDate = getDateKey(year, monthIndex, day)
            const record = recordsByDate[dayDate]
            const status = record
              ? record.present
                ? 'present'
                : 'absent'
              : 'unmarked'

            return (
              <button
                aria-label={`${formatLongDay(dayDate)}: ${
                  status === 'unmarked' ? 'no record' : status
                }`}
                aria-pressed={selectedDate === dayDate}
                className={`attendance-calendar-day ${status}${
                  selectedDate === dayDate ? ' selected' : ''
                }`}
                key={dayDate}
                onClick={() => onSelectDate(dayDate)}
                type="button"
              >
                {day}
              </button>
            )
          })}
        </div>
      </div>

      <div
        className="attendance-calendar-legend"
        role="group"
        aria-label="Calendar status"
      >
        <span>
          <i className="present" aria-hidden="true" />
          Present
        </span>
        <span>
          <i className="absent" aria-hidden="true" />
          Absent
        </span>
        <span>
          <i className="unmarked" aria-hidden="true" />
          No record
        </span>
      </div>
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
          <label className="lesson-field">
            <span>Topic taught</span>
            <input
              maxLength="500"
              onChange={(event) => setTopic(event.target.value)}
              placeholder="Enter lesson topic"
              type="text"
              value={topic}
            />
          </label>
          <label className="lesson-field">
            <span>Homework given</span>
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
                {lesson.homework && (
                  <small>
                    <span>Homework</span>
                    {lesson.homework}
                  </small>
                )}
              </li>
            ))}
          </ol>
        )}
      </div>
    </article>
  )
}

export default AttendancePage
