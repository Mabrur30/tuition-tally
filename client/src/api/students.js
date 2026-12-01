async function request(path, options) {
  const response = await fetch(path, options)
  const result = response.status === 204 ? null : await response.json()

  if (!response.ok) {
    throw new Error(result?.error ?? 'The request could not be completed.')
  }

  return result
}

export function getStudents() {
  return request('/api/students')
}

export function createStudent(student) {
  return request('/api/students', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(student),
  })
}

export function updateStudent(id, student) {
  return request(`/api/students/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(student),
  })
}

export function deleteStudent(id) {
  return request(`/api/students/${id}`, { method: 'DELETE' })
}
