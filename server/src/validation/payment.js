const mongoose = require('mongoose')
const { parseDayDate } = require('./date')

function isValidMonth(value) {
  return typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value)
}

function validatePaymentInput(input) {
  const data =
    input && typeof input === 'object' && !Array.isArray(input) ? input : {}
  const errors = {}
  const studentId =
    typeof data.studentId === 'string' &&
    mongoose.isObjectIdOrHexString(data.studentId)
      ? data.studentId
      : ''
  const date = parseDayDate(data.date)
  const note = typeof data.note === 'string' ? data.note.trim() : ''

  if (!studentId) {
    errors.studentId = 'A valid student ID is required.'
  }
  if (
    typeof data.amount !== 'number' ||
    !Number.isFinite(data.amount) ||
    data.amount <= 0
  ) {
    errors.amount = 'Amount must be a number greater than zero.'
  }
  if (!date) {
    errors.date = 'Date must be a real date in YYYY-MM-DD format.'
  }
  if (!isValidMonth(data.month)) {
    errors.month = 'Month must use the YYYY-MM format.'
  }
  if (data.note !== undefined && typeof data.note !== 'string') {
    errors.note = 'Note must be text.'
  } else if (note.length > 500) {
    errors.note = 'Note must be 500 characters or fewer.'
  }

  return {
    errors,
    value: {
      student: studentId,
      amount: data.amount,
      date,
      month: data.month,
      note,
    },
  }
}

module.exports = { isValidMonth, validatePaymentInput }
