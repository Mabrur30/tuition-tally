const assert = require('node:assert/strict')
const { test } = require('node:test')
const express = require('express')
const { createDueRouter } = require('../src/routes/due')
const tutorId = '507f1f77bcf86cd799439021'

async function startServer(testContext, studentModel, paymentModel) {
  const app = express()
  app.use((request, response, next) => {
    request.auth = { userId: tutorId }
    next()
  })
  app.use('/api/due', createDueRouter(studentModel, paymentModel))

  const server = app.listen(0, '127.0.0.1')
  testContext.after(
    () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()))
      }),
  )

  await new Promise((resolve, reject) => {
    server.once('listening', resolve)
    server.once('error', reject)
  })

  return `http://127.0.0.1:${server.address().port}`
}

function getCurrentMonth() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

test('GET /api/due validates month and returns the due summary', async (testContext) => {
  let queriedMonth
  const students = [
    { _id: 'student-1', name: 'Amina', class: '8', monthlyFee: 1000 },
  ]
  const payments = [{ student: 'student-1', amount: 400 }]
  const baseUrl = await startServer(
    testContext,
    {
      find: async (filter) => {
        assert.deepEqual(filter, { tutor: tutorId })
        return students
      },
    },
    {
      find: async (filter) => {
        queriedMonth = filter
        return payments
      },
    },
  )

  const response = await fetch(`${baseUrl}/api/due?month=2026-12`)
  const invalidResponse = await fetch(`${baseUrl}/api/due?month=2026-13`)

  assert.equal(response.status, 200)
  assert.deepEqual(queriedMonth, { month: '2026-12', tutor: tutorId })
  assert.deepEqual(await response.json(), {
    month: '2026-12',
    students: [
      {
        id: 'student-1',
        name: 'Amina',
        class: '8',
        monthlyFee: 1000,
        paid: 400,
        due: 600,
        status: 'partial',
      },
    ],
    totalFees: 1000,
    totalCollected: 400,
    totalDue: 600,
  })
  assert.equal(invalidResponse.status, 400)
})

test('GET /api/due defaults an omitted month to the current month', async (testContext) => {
  let queriedMonth
  const baseUrl = await startServer(
    testContext,
    {
      find: async (filter) => {
        assert.deepEqual(filter, { tutor: tutorId })
        return []
      },
    },
    {
      find: async (filter) => {
        queriedMonth = filter
        return []
      },
    },
  )

  const response = await fetch(`${baseUrl}/api/due`)

  assert.equal(response.status, 200)
  assert.deepEqual(queriedMonth, {
    month: getCurrentMonth(),
    tutor: tutorId,
  })
})

test('GET /api/due only counts the authenticated tutor students and payments', async (testContext) => {
  const ownStudent = {
    _id: 'student-a',
    name: 'Tutor A student',
    class: '8',
    monthlyFee: 1000,
  }
  const baseUrl = await startServer(
    testContext,
    {
      find: async (filter) => {
        assert.deepEqual(filter, { tutor: tutorId })
        return [ownStudent]
      },
    },
    {
      find: async (filter) => {
        assert.deepEqual(filter, { month: '2026-12', tutor: tutorId })
        return [{ student: ownStudent._id, amount: 300 }]
      },
    },
  )

  const response = await fetch(`${baseUrl}/api/due?month=2026-12`)
  const result = await response.json()

  assert.equal(response.status, 200)
  assert.equal(result.students.length, 1)
  assert.equal(result.totalFees, 1000)
  assert.equal(result.totalCollected, 300)
  assert.equal(result.totalDue, 700)
})
