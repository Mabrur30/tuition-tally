import { apiRequest } from './request.js'

export function getMonthlyDue(month) {
  return apiRequest(`/api/due?month=${encodeURIComponent(month)}`)
}
