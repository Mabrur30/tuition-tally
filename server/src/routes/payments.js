const express = require('express')
const mongoose = require('mongoose')
const Payment = require('../models/Payment')
const Student = require('../models/Student')
const { isValidMonth, validatePaymentInput } = require('../validation/payment')

function sendValidationError(response, errors) {
  return response.status(400).json({
    error: Object.values(errors).join(' '),
    errors,
  })
}

function createPaymentRouter(PaymentModel = Payment, StudentModel = Student) {
  const router = express.Router()

  router.post('/', async (request, response) => {
    const { errors, value } = validatePaymentInput(request.body)
    if (Object.keys(errors).length > 0) {
      return sendValidationError(response, errors)
    }

    const tutor = request.auth.userId
    const student = await StudentModel.exists({ _id: value.student, tutor })
    if (!student) {
      return response.status(404).json({ error: 'Student not found.' })
    }

    const payment = await PaymentModel.create({ ...value, tutor })
    response.status(201).json(payment)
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

    const payments = await PaymentModel.find({
      student: studentId,
      tutor,
    }).sort({
      date: -1,
      createdAt: -1,
    })
    response.json(payments)
  })

  router.get('/month/:month', async (request, response) => {
    const { month } = request.params
    if (!isValidMonth(month)) {
      return response
        .status(400)
        .json({ error: 'Month must use the YYYY-MM format.' })
    }

    const payments = await PaymentModel.find({
      month,
      tutor: request.auth.userId,
    }).sort({
      date: -1,
      createdAt: -1,
    })
    response.json(payments)
  })

  router.delete('/:id', async (request, response) => {
    if (!mongoose.isObjectIdOrHexString(request.params.id)) {
      return response.status(400).json({ error: 'Invalid payment id.' })
    }

    const payment = await PaymentModel.findOneAndDelete({
      _id: request.params.id,
      tutor: request.auth.userId,
    })
    if (!payment) {
      return response.status(404).json({ error: 'Payment not found.' })
    }

    response.status(204).end()
  })

  return router
}

module.exports = createPaymentRouter()
module.exports.createPaymentRouter = createPaymentRouter
