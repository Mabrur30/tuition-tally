const assert = require('node:assert/strict')
const { test } = require('node:test')
const express = require('express')
const { createStudentRouter } = require('../src/routes/students')

const studentId = '507f1f77bcf86cd799439011'
const tutorId = '507f1f77bcf86cd799439021'
const otherTutorId = '507f1f77bcf86cd799439022'
const validStudent = {
  name: 'Amina Rahman',
  class: 'Grade 8',
  monthlyFee: 2500,
  guardianPhone: '01712345678',
}

async function startServer(
  testContext,
  studentModel,
  authenticatedTutor = tutorId,
) {
  const app = express()
  app.use(express.json())
  app.use((request, response, next) => {
    request.auth = { userId: authenticatedTutor }
    next()
  })
  app.use('/api/students', createStudentRouter(studentModel))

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

test('GET /api/students returns the student list', async (testContext) => {
  const students = [{ _id: studentId, ...validStudent }]
  const baseUrl = await startServer(testContext, {
    find: async (filter) => {
      assert.deepEqual(filter, { tutor: tutorId })
      return students
    },
  })

  const response = await fetch(`${baseUrl}/api/students`)

  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), students)
})

test('POST /api/students validates and creates a student', async (testContext) => {
  let createdStudent
  const baseUrl = await startServer(testContext, {
    create: async (student) => {
      createdStudent = student
      return { _id: studentId, ...student }
    },
  })

  const response = await fetch(
    `${baseUrl}/api/students`,
    jsonOptions('POST', { ...validStudent, tutor: otherTutorId }),
  )

  assert.equal(response.status, 201)
  assert.deepEqual(createdStudent, { ...validStudent, tutor: tutorId })
  assert.deepEqual(await response.json(), {
    _id: studentId,
    ...validStudent,
    tutor: tutorId,
  })
})

test('POST /api/students rejects an empty name and a negative fee', async (testContext) => {
  let createCalls = 0
  const baseUrl = await startServer(testContext, {
    create: async () => {
      createCalls += 1
    },
  })

  for (const invalidStudent of [
    { ...validStudent, name: '' },
    { ...validStudent, monthlyFee: -1 },
  ]) {
    const response = await fetch(
      `${baseUrl}/api/students`,
      jsonOptions('POST', invalidStudent),
    )
    const result = await response.json()

    assert.equal(response.status, 400)
    assert.equal(typeof result.error, 'string')
  }

  assert.equal(createCalls, 0)
})

test('PUT /api/students/:id updates a student', async (testContext) => {
  let updateArguments
  const updatedStudent = { _id: studentId, ...validStudent, name: 'Amina R.' }
  const baseUrl = await startServer(testContext, {
    findOneAndUpdate: async (...args) => {
      updateArguments = args
      return updatedStudent
    },
  })
  const update = { ...validStudent, name: 'Amina R.' }

  const response = await fetch(
    `${baseUrl}/api/students/${studentId}`,
    jsonOptions('PUT', update),
  )

  assert.equal(response.status, 200)
  assert.deepEqual(updateArguments, [
    { _id: studentId, tutor: tutorId },
    update,
    { new: true, runValidators: true },
  ])
  assert.deepEqual(await response.json(), updatedStudent)
})

test('PUT and DELETE return 404 when the student does not exist', async (testContext) => {
  const baseUrl = await startServer(testContext, {
    findOneAndUpdate: async () => null,
    findOneAndDelete: async () => null,
  })

  const updateResponse = await fetch(
    `${baseUrl}/api/students/${studentId}`,
    jsonOptions('PUT', validStudent),
  )
  const deleteResponse = await fetch(`${baseUrl}/api/students/${studentId}`, {
    method: 'DELETE',
  })

  assert.equal(updateResponse.status, 404)
  assert.equal((await updateResponse.json()).error, 'Student not found.')
  assert.equal(deleteResponse.status, 404)
  assert.equal((await deleteResponse.json()).error, 'Student not found.')
})

test('PUT and DELETE reject malformed student ids', async (testContext) => {
  let modelCalls = 0
  const baseUrl = await startServer(testContext, {
    findOneAndUpdate: async () => {
      modelCalls += 1
    },
    findOneAndDelete: async () => {
      modelCalls += 1
    },
  })

  const updateResponse = await fetch(
    `${baseUrl}/api/students/not-an-id`,
    jsonOptions('PUT', validStudent),
  )
  const deleteResponse = await fetch(`${baseUrl}/api/students/not-an-id`, {
    method: 'DELETE',
  })

  assert.equal(updateResponse.status, 400)
  assert.equal(deleteResponse.status, 400)
  assert.equal(modelCalls, 0)
})

test('DELETE /api/students/:id returns 204 after deletion', async (testContext) => {
  let deletedId
  const baseUrl = await startServer(testContext, {
    findOneAndDelete: async (filter) => {
      deletedId = filter._id
      return { _id: filter._id, ...validStudent }
    },
  })

  const response = await fetch(`${baseUrl}/api/students/${studentId}`, {
    method: 'DELETE',
  })

  assert.equal(response.status, 204)
  assert.equal(deletedId, studentId)
})

test('a tutor cannot read, edit, or delete another tutor student', async (testContext) => {
  const filters = {}
  const otherTutorStudent = {
    _id: studentId,
    tutor: otherTutorId,
    ...validStudent,
  }
  const baseUrl = await startServer(
    testContext,
    {
      find: async (filter) => {
        filters.list = filter
        return [otherTutorStudent].filter(
          (student) => student.tutor === filter.tutor,
        )
      },
      findOneAndUpdate: async (filter) => {
        filters.update = filter
        return otherTutorStudent.tutor === filter.tutor
          ? otherTutorStudent
          : null
      },
      findOneAndDelete: async (filter) => {
        filters.delete = filter
        return otherTutorStudent.tutor === filter.tutor
          ? otherTutorStudent
          : null
      },
    },
    tutorId,
  )

  const listResponse = await fetch(`${baseUrl}/api/students`)
  const updateResponse = await fetch(
    `${baseUrl}/api/students/${studentId}`,
    jsonOptions('PUT', validStudent),
  )
  const deleteResponse = await fetch(`${baseUrl}/api/students/${studentId}`, {
    method: 'DELETE',
  })

  assert.equal(listResponse.status, 200)
  assert.deepEqual(await listResponse.json(), [])
  assert.equal(updateResponse.status, 404)
  assert.equal(deleteResponse.status, 404)
  assert.deepEqual(filters, {
    list: { tutor: tutorId },
    update: { _id: studentId, tutor: tutorId },
    delete: { _id: studentId, tutor: tutorId },
  })
})
