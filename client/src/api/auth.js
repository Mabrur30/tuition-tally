import { apiRequest } from './request.js'

export function register(credentials) {
  return apiRequest('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(credentials),
  })
}

export function login(credentials) {
  return apiRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  })
}

export async function getCurrentUser() {
  const result = await apiRequest('/api/auth/me')
  return result.user
}
