const express = require('express')
const Payment = require('../models/Payment')
const Student = require('../models/Student')
const { isValidMonth } = require('../validation/payment')
const { calculateMonthlyDue } = require('../services/monthlyDue')

function getCurrentMonth() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

function createDueRouter(StudentModel = Student, PaymentModel = Payment) {
  const router = express.Router()

  router.get('/', async (request, response) => {
    const tutor = request.auth.userId
    const month = request.query.month ?? getCurrentMonth()
    if (!isValidMonth(month)) {
      return response
        .status(400)
        .json({ error: 'Month must use the YYYY-MM format.' })
    }

    const [students, payments] = await Promise.all([
      StudentModel.find({ tutor }),
      PaymentModel.find({ month, tutor }),
    ])
    response.json({ month, ...calculateMonthlyDue(students, payments) })
  })

  return router
}

module.exports = createDueRouter()
module.exports.createDueRouter = createDueRouter
