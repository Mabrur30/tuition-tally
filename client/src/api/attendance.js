import { apiRequest } from './request.js'

export function getAttendanceForDate(date) {
  return apiRequest(`/api/attendance/date/${encodeURIComponent(date)}`)
}

export function getStudentAttendance(studentId) {
  return apiRequest(`/api/attendance/student/${encodeURIComponent(studentId)}`)
}

export function markAttendance(attendance) {
  return apiRequest('/api/attendance', {
    method: 'POST',
    body: JSON.stringify(attendance),
  })
}
