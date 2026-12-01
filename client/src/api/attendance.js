async function request(path, options) {
  const response = await fetch(path, options)
  const result = response.status === 204 ? null : await response.json()

  if (!response.ok) {
    throw new Error(result?.error ?? 'The request could not be completed.')
  }

  return result
}

export function getAttendanceForDate(date) {
  return request(`/api/attendance/date/${encodeURIComponent(date)}`)
}

export function getStudentAttendance(studentId) {
  return request(`/api/attendance/student/${encodeURIComponent(studentId)}`)
}

export function markAttendance(attendance) {
  return request('/api/attendance', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(attendance),
  })
}
