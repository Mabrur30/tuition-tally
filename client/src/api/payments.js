import { apiRequest } from './request.js'

export function createPayment(payment) {
  return apiRequest('/api/payments', {
    method: 'POST',
    body: JSON.stringify(payment),
  })
}

export function getStudentPayments(studentId) {
  return apiRequest(`/api/payments/student/${encodeURIComponent(studentId)}`)
}

export function getPaymentsForMonth(month) {
  return apiRequest(`/api/payments/month/${encodeURIComponent(month)}`)
}

export function deletePayment(paymentId) {
  return apiRequest(`/api/payments/${encodeURIComponent(paymentId)}`, {
    method: 'DELETE',
  })
}
