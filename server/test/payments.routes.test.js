const assert = require('node:assert/strict')
const { test } = require('node:test')
const express = require('express')
const { createPaymentRouter } = require('../src/routes/payments')

const studentId = '507f1f77bcf86cd799439011'
const paymentId = '507f1f77bcf86cd799439012'
const tutorId = '507f1f77bcf86cd799439021'
const otherTutorId = '507f1f77bcf86cd799439022'
const validPayment = {
  studentId,
  amount: 1250,
  date: '2026-12-01',
  month: '2026-12',
  note: 'December tuition',
}

async function startServer(
  testContext,
  paymentModel,
  studentModel,
  authenticatedTutor = tutorId,
) {
  const app = express()
  app.use(express.json())
  app.use((request, response, next) => {
    request.auth = { userId: authenticatedTutor }
    next()
  })
  app.use('/api/payments', createPaymentRouter(paymentModel, studentModel))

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

function jsonOptions(method, body) {
  return {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }
}

function sortedQuery(rows, onSort = () => {}) {
  return {
    sort(sort) {
      onSort(sort)
      return Promise.resolve(rows)
    },
  }
}

test('POST /api/payments validates and records a payment', async (testContext) => {
  let createdPayment
  const payment = {
    _id: paymentId,
    student: studentId,
    tutor: tutorId,
    amount: validPayment.amount,
    date: new Date(`${validPayment.date}T00:00:00.000Z`),
    month: validPayment.month,
    note: validPayment.note,
  }
  const baseUrl = await startServer(
    testContext,
    {
      create: async (value) => {
        createdPayment = value
        return payment
      },
    },
    {
      exists: async (filter) => {
        assert.deepEqual(filter, { _id: studentId, tutor: tutorId })
        return { _id: studentId }
      },
    },
  )

  const response = await fetch(
    `${baseUrl}/api/payments`,
    jsonOptions('POST', { ...validPayment, tutor: otherTutorId }),
  )

  assert.equal(response.status, 201)
  assert.deepEqual(createdPayment, {
    student: studentId,
    tutor: tutorId,
    amount: validPayment.amount,
    date: new Date(`${validPayment.date}T00:00:00.000Z`),
    month: validPayment.month,
    note: validPayment.note,
  })
  assert.deepEqual(await response.json(), {
    ...payment,
    date: payment.date.toISOString(),
  })
})

test('POST /api/payments rejects zero and negative amounts', async (testContext) => {
  let createCalls = 0
  const baseUrl = await startServer(
    testContext,
    {
      create: async () => {
        createCalls += 1
      },
    },
    { exists: async () => ({ _id: studentId }) },
  )

  for (const amount of [0, -1]) {
    const response = await fetch(
      `${baseUrl}/api/payments`,
      jsonOptions('POST', { ...validPayment, amount }),
    )
    const result = await response.json()

    assert.equal(response.status, 400)
    assert.match(result.error, /greater than zero/)
    assert.ok(result.errors.amount)
  }

  assert.equal(createCalls, 0)
})

test('POST /api/payments returns 404 for an unknown student', async (testContext) => {
  const baseUrl = await startServer(
    testContext,
    { create: async () => assert.fail('Unknown student payment was saved') },
    { exists: async () => null },
  )

  const response = await fetch(
    `${baseUrl}/api/payments`,
    jsonOptions('POST', validPayment),
  )

  assert.equal(response.status, 404)
  assert.equal((await response.json()).error, 'Student not found.')
})

test('POST /api/payments returns 404 for another tutor student', async (testContext) => {
  let createCalls = 0
  const baseUrl = await startServer(
    testContext,
    {
      create: async () => {
        createCalls += 1
      },
    },
    {
      exists: async (filter) => {
        assert.deepEqual(filter, { _id: studentId, tutor: tutorId })
        return filter.tutor === otherTutorId ? { _id: studentId } : null
      },
    },
  )

  const response = await fetch(
    `${baseUrl}/api/payments`,
    jsonOptions('POST', validPayment),
  )

  assert.equal(response.status, 404)
  assert.equal((await response.json()).error, 'Student not found.')
  assert.equal(createCalls, 0)
})

test('GET /api/payments/student/:studentId returns newest-first payments', async (testContext) => {
  let sortOptions
  const payments = [{ _id: paymentId, amount: 1250 }]
  const baseUrl = await startServer(
    testContext,
    {
      find: (filter) => {
        assert.deepEqual(filter, { student: studentId, tutor: tutorId })
        return sortedQuery(payments, (sort) => {
          sortOptions = sort
        })
      },
    },
    {
      exists: async (filter) => {
        assert.deepEqual(filter, { _id: studentId, tutor: tutorId })
        return { _id: studentId }
      },
    },
  )

  const response = await fetch(`${baseUrl}/api/payments/student/${studentId}`)

  assert.equal(response.status, 200)
  assert.deepEqual(sortOptions, { date: -1, createdAt: -1 })
  assert.deepEqual(await response.json(), payments)
})

test('GET /api/payments/month/:month validates and filters the month', async (testContext) => {
  let findFilter
  const payments = [{ _id: paymentId, month: '2026-12' }]
  const baseUrl = await startServer(testContext, {
    find: (filter) => {
      findFilter = filter
      return sortedQuery(payments)
    },
  })

  const response = await fetch(`${baseUrl}/api/payments/month/2026-12`)
  const invalidResponse = await fetch(`${baseUrl}/api/payments/month/2026-13`)

  assert.equal(response.status, 200)
  assert.deepEqual(findFilter, { month: '2026-12', tutor: tutorId })
  assert.deepEqual(await response.json(), payments)
  assert.equal(invalidResponse.status, 400)
})

test('DELETE /api/payments/:id deletes a payment or returns 404', async (testContext) => {
  let deletedId
  let exists = true
  const baseUrl = await startServer(testContext, {
    findOneAndDelete: async (filter) => {
      deletedId = filter._id
      assert.deepEqual(filter, { _id: paymentId, tutor: tutorId })
      return exists ? { _id: filter._id } : null
    },
  })

  const deletedResponse = await fetch(`${baseUrl}/api/payments/${paymentId}`, {
    method: 'DELETE',
  })
  exists = false
  const missingResponse = await fetch(`${baseUrl}/api/payments/${paymentId}`, {
    method: 'DELETE',
  })
  const invalidResponse = await fetch(`${baseUrl}/api/payments/not-an-id`, {
    method: 'DELETE',
  })

  assert.equal(deletedResponse.status, 204)
  assert.equal(deletedId, paymentId)
  assert.equal(missingResponse.status, 404)
  assert.equal((await missingResponse.json()).error, 'Payment not found.')
  assert.equal(invalidResponse.status, 400)
})
