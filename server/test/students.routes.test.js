const assert = require('node:assert/strict')
const { test } = require('node:test')
const express = require('express')
const { createStudentRouter } = require('../src/routes/students')

const studentId = '507f1f77bcf86cd799439011'
const validStudent = {
  name: 'Amina Rahman',
  class: 'Grade 8',
  monthlyFee: 2500,
  guardianPhone: '01712345678',
}

async function startServer(testContext, studentModel) {
  const app = express()
  app.use(express.json())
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
    find: async () => students,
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
    jsonOptions('POST', validStudent),
  )

  assert.equal(response.status, 201)
  assert.deepEqual(createdStudent, validStudent)
  assert.deepEqual(await response.json(), {
    _id: studentId,
    ...validStudent,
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
    findByIdAndUpdate: async (...args) => {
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
    studentId,
    update,
    { new: true, runValidators: true },
  ])
  assert.deepEqual(await response.json(), updatedStudent)
})

test('PUT and DELETE return 404 when the student does not exist', async (testContext) => {
  const baseUrl = await startServer(testContext, {
    findByIdAndUpdate: async () => null,
    findByIdAndDelete: async () => null,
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
    findByIdAndUpdate: async () => {
      modelCalls += 1
    },
    findByIdAndDelete: async () => {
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
    findByIdAndDelete: async (id) => {
      deletedId = id
      return { _id: id, ...validStudent }
    },
  })

  const response = await fetch(`${baseUrl}/api/students/${studentId}`, {
    method: 'DELETE',
  })

  assert.equal(response.status, 204)
  assert.equal(deletedId, studentId)
})
