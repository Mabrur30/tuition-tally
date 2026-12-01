async function request(path, options) {
  const response = await fetch(path, options)
  const result = response.status === 204 ? null : await response.json()

  if (!response.ok) {
    throw new Error(result?.error ?? 'The request could not be completed.')
  }

  return result
}

export function createPayment(payment) {
  return request('/api/payments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payment),
  })
}

export function getStudentPayments(studentId) {
  return request(`/api/payments/student/${encodeURIComponent(studentId)}`)
}

export function getPaymentsForMonth(month) {
  return request(`/api/payments/month/${encodeURIComponent(month)}`)
}

export function deletePayment(paymentId) {
  return request(`/api/payments/${encodeURIComponent(paymentId)}`, {
    method: 'DELETE',
  })
}
