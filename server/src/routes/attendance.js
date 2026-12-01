const express = require('express')
const mongoose = require('mongoose')
const Attendance = require('../models/Attendance')
const Student = require('../models/Student')
const { parseDayDate } = require('../validation/date')
const { validateAttendanceInput } = require('../validation/attendance')

function sendValidationError(response, errors) {
  return response.status(400).json({
    error: Object.values(errors).join(' '),
    errors,
  })
}

function createAttendanceRouter(
  AttendanceModel = Attendance,
  StudentModel = Student,
) {
  const router = express.Router()

  router.post('/', async (request, response) => {
    const { errors, value } = validateAttendanceInput(request.body)
    if (Object.keys(errors).length > 0) {
      return sendValidationError(response, errors)
    }

    const tutor = request.auth.userId
    const student = await StudentModel.exists({
      _id: value.student,
      tutor,
    })
    if (!student) {
      return response.status(404).json({ error: 'Student not found.' })
    }

    const attendance = await AttendanceModel.findOneAndUpdate(
      { student: value.student, date: value.date, tutor },
      {
        $set: {
          tutor,
          present: value.present,
          topic: value.topic,
          homework: value.homework,
        },
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    )
    response.json(attendance)
  })

  router.get('/student/:studentId', async (request, response) => {
    const { studentId } = request.params
    if (!mongoose.isObjectIdOrHexString(studentId)) {
      return response.status(400).json({ error: 'Invalid student id.' })
    }

    const tutor = request.auth.userId
    const student = await StudentModel.exists({ _id: studentId, tutor })
    if (!student) {
      return response.status(404).json({ error: 'Student not found.' })
    }

    const attendance = await AttendanceModel.find({
      student: studentId,
      tutor,
    }).sort({ date: -1, createdAt: -1 })
    response.json(attendance)
  })

  router.get('/date/:date', async (request, response) => {
    const date = parseDayDate(request.params.date)
    if (!date) {
      return response.status(400).json({
        error: 'Date must be a real date in YYYY-MM-DD format.',
      })
    }

    const attendance = await AttendanceModel.find({
      date,
      tutor: request.auth.userId,
    }).sort({ student: 1 })
    response.json(attendance)
  })

  return router
}

module.exports = createAttendanceRouter()
module.exports.createAttendanceRouter = createAttendanceRouter
