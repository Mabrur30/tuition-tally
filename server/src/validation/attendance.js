const mongoose = require('mongoose')
const { parseDayDate } = require('./date')

function validateAttendanceInput(input) {
  const data =
    input && typeof input === 'object' && !Array.isArray(input) ? input : {}
  const errors = {}
  const studentId =
    typeof data.studentId === 'string' &&
    mongoose.isObjectIdOrHexString(data.studentId)
      ? data.studentId
      : ''
  const date = parseDayDate(data.date)
  const topic = typeof data.topic === 'string' ? data.topic.trim() : ''
  const homework = typeof data.homework === 'string' ? data.homework.trim() : ''

  if (!studentId) {
    errors.studentId = 'A valid student ID is required.'
  }
  if (!date) {
    errors.date = 'Date must be a real date in YYYY-MM-DD format.'
  }
  if (typeof data.present !== 'boolean') {
    errors.present = 'Present must be true or false.'
  }
  if (data.topic !== undefined && typeof data.topic !== 'string') {
    errors.topic = 'Topic must be text.'
  } else if (topic.length > 500) {
    errors.topic = 'Topic must be 500 characters or fewer.'
  }
  if (data.homework !== undefined && typeof data.homework !== 'string') {
    errors.homework = 'Homework must be text.'
  } else if (homework.length > 500) {
    errors.homework = 'Homework must be 500 characters or fewer.'
  }

  return {
    errors,
    value: { student: studentId, date, present: data.present, topic, homework },
  }
}

module.exports = { validateAttendanceInput }
