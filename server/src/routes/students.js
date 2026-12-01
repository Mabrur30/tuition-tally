const express = require('express')
const mongoose = require('mongoose')
const Student = require('../models/Student')
const { validateStudentInput } = require('../validation/student')

function sendValidationError(response, errors) {
  return response.status(400).json({
    error: Object.values(errors).join(' '),
    errors,
  })
}

function createStudentRouter(StudentModel = Student) {
  const router = express.Router()

  router.get('/', async (request, response) => {
    const students = await StudentModel.find({ tutor: request.auth.userId })
    response.json(students)
  })

  router.post('/', async (request, response) => {
    const { errors, value } = validateStudentInput(request.body)
    if (Object.keys(errors).length > 0) {
      return sendValidationError(response, errors)
    }

    const student = await StudentModel.create({
      ...value,
      tutor: request.auth.userId,
    })
    response.status(201).json(student)
  })

  router.put('/:id', async (request, response) => {
    if (!mongoose.isObjectIdOrHexString(request.params.id)) {
      return response.status(400).json({ error: 'Invalid student id.' })
    }

    const { errors, value } = validateStudentInput(request.body)
    if (Object.keys(errors).length > 0) {
      return sendValidationError(response, errors)
    }

    const student = await StudentModel.findOneAndUpdate(
      { _id: request.params.id, tutor: request.auth.userId },
      value,
      { new: true, runValidators: true },
    )
    if (!student) {
      return response.status(404).json({ error: 'Student not found.' })
    }

    response.json(student)
  })

  router.delete('/:id', async (request, response) => {
    if (!mongoose.isObjectIdOrHexString(request.params.id)) {
      return response.status(400).json({ error: 'Invalid student id.' })
    }

    const student = await StudentModel.findOneAndDelete({
      _id: request.params.id,
      tutor: request.auth.userId,
    })
    if (!student) {
      return response.status(404).json({ error: 'Student not found.' })
    }

    response.status(204).end()
  })

  return router
}

module.exports = createStudentRouter()
module.exports.createStudentRouter = createStudentRouter
