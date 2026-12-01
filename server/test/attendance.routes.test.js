const assert = require('node:assert/strict')
const { test } = require('node:test')
const express = require('express')
const { createAttendanceRouter } = require('../src/routes/attendance')

const studentId = '507f1f77bcf86cd799439011'
const tutorId = '507f1f77bcf86cd799439021'
const otherTutorId = '507f1f77bcf86cd799439022'
const day = '2026-12-01'
const validAttendance = {
  studentId,
  date: day,
  present: true,
  topic: 'Fractions',
  homework: 'Pages 10-11',
}

async function startServer(
  testContext,
  attendanceModel,
  studentModel,
  authenticatedTutor = tutorId,
) {
  const app = express()
  app.use(express.json())
  app.use((request, response, next) => {
    request.auth = { userId: authenticatedTutor }
    next()
  })
  app.use(
    '/api/attendance',
    createAttendanceRouter(attendanceModel, studentModel),
  )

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

test('marking the same student twice on one day updates one record', async (testContext) => {
  const records = new Map()
  const upsertCalls = []
  const attendanceModel = {
    async findOneAndUpdate(filter, update, options) {
      upsertCalls.push({ filter, update, options })
      const key = `${filter.tutor}:${filter.student}:${filter.date.toISOString()}`
      const existing = records.get(key)
      const record = {
        _id: existing?._id ?? 'attendance-1',
        tutor: filter.tutor,
        student: filter.student,
        date: filter.date,
        ...existing,
        ...update.$set,
      }
      records.set(key, record)
      return record
    },
  }
  const baseUrl = await startServer(testContext, attendanceModel, {
    exists: async (filter) => {
      assert.deepEqual(filter, { _id: studentId, tutor: tutorId })
      return { _id: studentId }
    },
  })

  const firstResponse = await fetch(
    `${baseUrl}/api/attendance`,
    jsonOptions('POST', { ...validAttendance, tutor: otherTutorId }),
  )
  const secondAttendance = {
    ...validAttendance,
    topic: 'Equivalent fractions',
    homework: 'Exercise 3',
  }
  const secondResponse = await fetch(
    `${baseUrl}/api/attendance`,
    jsonOptions('POST', secondAttendance),
  )

  assert.equal(firstResponse.status, 200)
  assert.equal(secondResponse.status, 200)
  assert.equal(records.size, 1)
  assert.equal(upsertCalls.length, 2)
  assert.deepEqual(upsertCalls[0].filter, {
    student: studentId,
    date: new Date(`${day}T00:00:00.000Z`),
    tutor: tutorId,
  })
  assert.equal(upsertCalls[0].update.$set.tutor, tutorId)
  assert.equal(upsertCalls[0].options.upsert, true)
  assert.equal(upsertCalls[1].options.upsert, true)
  assert.equal(records.values().next().value.topic, 'Equivalent fractions')
  assert.equal(records.values().next().value.homework, 'Exercise 3')
  assert.equal(
    (await secondResponse.json())._id,
    (await firstResponse.json())._id,
  )
})

test('POST /api/attendance rejects invalid fields and unknown students', async (testContext) => {
  let studentLookupCount = 0
  const baseUrl = await startServer(
    testContext,
    {
      findOneAndUpdate: async () => {
        assert.fail('Invalid attendance must not be saved')
      },
    },
    {
      exists: async (filter) => {
        assert.deepEqual(filter, { _id: studentId, tutor: tutorId })
        studentLookupCount += 1
        return null
      },
    },
  )

  const invalidResponse = await fetch(
    `${baseUrl}/api/attendance`,
    jsonOptions('POST', { ...validAttendance, date: '2026-02-30' }),
  )
  const unknownStudentResponse = await fetch(
    `${baseUrl}/api/attendance`,
    jsonOptions('POST', validAttendance),
  )

  assert.equal(invalidResponse.status, 400)
  assert.equal(
    (await invalidResponse.json()).errors.date,
    'Date must be a real date in YYYY-MM-DD format.',
  )
  assert.equal(unknownStudentResponse.status, 404)
  assert.equal(
    (await unknownStudentResponse.json()).error,
    'Student not found.',
  )
  assert.equal(studentLookupCount, 1)
})

test('GET student attendance is newest first', async (testContext) => {
  let sortOptions
  const rows = [{ date: new Date(`${day}T00:00:00.000Z`).toISOString() }]
  const baseUrl = await startServer(
    testContext,
    {
      find: (filter) => {
        assert.deepEqual(filter, { student: studentId, tutor: tutorId })
        return sortedQuery(rows, (sort) => {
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

  const response = await fetch(`${baseUrl}/api/attendance/student/${studentId}`)

  assert.equal(response.status, 200)
  assert.deepEqual(sortOptions, { date: -1, createdAt: -1 })
  assert.deepEqual(await response.json(), rows)
})

test('GET date attendance uses a validated day-only date', async (testContext) => {
  let findFilter
  const rows = [{ student: studentId, present: true }]
  const baseUrl = await startServer(
    testContext,
    {
      find: (filter) => {
        findFilter = filter
        return sortedQuery(rows)
      },
    },
    { exists: async () => null },
  )

  const response = await fetch(`${baseUrl}/api/attendance/date/${day}`)

  assert.equal(response.status, 200)
  assert.deepEqual(findFilter, {
    date: new Date(`${day}T00:00:00.000Z`),
    tutor: tutorId,
  })
  assert.deepEqual(await response.json(), rows)
})

test('GET attendance routes reject invalid identifiers and dates', async (testContext) => {
  const baseUrl = await startServer(
    testContext,
    { find: () => assert.fail('Invalid query must not be run') },
    { exists: () => assert.fail('Invalid student ID must not be checked') },
  )

  const studentResponse = await fetch(
    `${baseUrl}/api/attendance/student/not-an-id`,
  )
  const dateResponse = await fetch(`${baseUrl}/api/attendance/date/2026-02-30`)

  assert.equal(studentResponse.status, 400)
  assert.equal(dateResponse.status, 400)
})
