import { apiRequest } from './request.js'

export function getStudents() {
  return apiRequest('/api/students')
}

export function createStudent(student) {
  return apiRequest('/api/students', {
    method: 'POST',
    body: JSON.stringify(student),
  })
}

export function updateStudent(id, student) {
  return apiRequest(`/api/students/${id}`, {
    method: 'PUT',
    body: JSON.stringify(student),
  })
}

export function deleteStudent(id) {
  return apiRequest(`/api/students/${id}`, { method: 'DELETE' })
}
