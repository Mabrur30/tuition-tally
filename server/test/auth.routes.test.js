const assert = require('node:assert/strict')
const bcrypt = require('bcrypt')
const { test } = require('node:test')
const express = require('express')
const jwt = require('jsonwebtoken')
const { createRequireAuth } = require('../src/middleware/requireAuth')
const { createAuthRouter, INVALID_CREDENTIALS } = require('../src/routes/auth')

const jwtSecret = 'test-secret-with-enough-entropy'
const userId = '507f1f77bcf86cd799439011'
const validRegistration = {
  name: 'Tutor Example',
  email: 'Tutor@Example.test',
  password: 'a-simple-password',
}
const user = {
  _id: userId,
  name: 'Tutor Example',
  email: 'tutor@example.test',
}

async function startServer(testContext, userModel) {
  const app = express()
  app.use(express.json())
  app.use('/api/auth', createAuthRouter(userModel, { jwtSecret }))
  app.use(
    '/api/protected',
    createRequireAuth(jwtSecret),
    (request, response) => {
      response.json({ userId: request.auth.userId })
    },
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

function jsonOptions(body) {
  return {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }
}

test('POST /api/auth/register stores a bcrypt hash and returns a token', async (context) => {
  let createdUser
  const baseUrl = await startServer(context, {
    findOne: async (filter) => {
      assert.deepEqual(filter, { email: 'tutor@example.test' })
      return null
    },
    create: async (value) => {
      createdUser = value
      return { _id: userId, ...value }
    },
  })

  const response = await fetch(
    `${baseUrl}/api/auth/register`,
    jsonOptions(validRegistration),
  )
  const result = await response.json()

  assert.equal(response.status, 201)
  assert.equal(createdUser.name, validRegistration.name)
  assert.equal(createdUser.email, 'tutor@example.test')
  assert.notEqual(createdUser.passwordHash, validRegistration.password)
  assert.equal(
    await bcrypt.compare(validRegistration.password, createdUser.passwordHash),
    true,
  )
  assert.deepEqual(result.user, {
    id: userId,
    name: user.name,
    email: user.email,
  })
  assert.equal(
    jwt.verify(result.token, jwtSecret).exp -
      jwt.verify(result.token, jwtSecret).iat,
    28800,
  )
  assert.equal(Object.hasOwn(result.user, 'passwordHash'), false)
})

test('POST /api/auth/register rejects a duplicate email', async (context) => {
  let createCalls = 0
  const baseUrl = await startServer(context, {
    findOne: async () => user,
    create: async () => {
      createCalls += 1
    },
  })

  const response = await fetch(
    `${baseUrl}/api/auth/register`,
    jsonOptions(validRegistration),
  )

  assert.equal(response.status, 409)
  assert.equal((await response.json()).error, 'Email is already registered.')
  assert.equal(createCalls, 0)
})

test('POST /api/auth/login signs in with valid credentials', async (context) => {
  const password = 'correct-password'
  const passwordHash = await bcrypt.hash(password, 4)
  const baseUrl = await startServer(context, {
    findOne: (filter) => ({
      select: async (selection) => {
        assert.deepEqual(filter, { email: user.email })
        assert.equal(selection, '+passwordHash')
        return { ...user, passwordHash }
      },
    }),
  })

  const response = await fetch(
    `${baseUrl}/api/auth/login`,
    jsonOptions({ email: 'TUTOR@EXAMPLE.TEST', password }),
  )
  const result = await response.json()

  assert.equal(response.status, 200)
  assert.deepEqual(result.user, {
    id: userId,
    name: user.name,
    email: user.email,
  })
  assert.equal(jwt.verify(result.token, jwtSecret).sub, userId)
})

test('POST /api/auth/login gives the same error for an unknown email and wrong password', async (context) => {
  const passwordHash = await bcrypt.hash('correct-password', 4)
  const baseUrl = await startServer(context, {
    findOne: (filter) => ({
      select: async () =>
        filter.email === user.email ? { ...user, passwordHash } : null,
    }),
  })

  const wrongPassword = await fetch(
    `${baseUrl}/api/auth/login`,
    jsonOptions({ email: user.email, password: 'incorrect-password' }),
  )
  const unknownEmail = await fetch(
    `${baseUrl}/api/auth/login`,
    jsonOptions({
      email: 'unknown@example.test',
      password: 'incorrect-password',
    }),
  )

  assert.equal(wrongPassword.status, 401)
  assert.equal(unknownEmail.status, 401)
  assert.deepEqual(await wrongPassword.json(), { error: INVALID_CREDENTIALS })
  assert.deepEqual(await unknownEmail.json(), { error: INVALID_CREDENTIALS })
})

test('protected route rejects missing and invalid tokens', async (context) => {
  const baseUrl = await startServer(context, {})

  const missingToken = await fetch(`${baseUrl}/api/protected`)
  const invalidToken = await fetch(`${baseUrl}/api/protected`, {
    headers: { Authorization: 'Bearer not-a-token' },
  })

  assert.equal(missingToken.status, 401)
  assert.equal(invalidToken.status, 401)
  assert.deepEqual(await missingToken.json(), {
    error: 'Authentication required.',
  })
})

test('valid token identifies the user and opens a protected route', async (context) => {
  let lookedUpUserId
  const baseUrl = await startServer(context, {
    findById: async (id) => {
      lookedUpUserId = id
      return user
    },
  })
  const token = jwt.sign({ sub: userId }, jwtSecret, { expiresIn: '8h' })
  const headers = { Authorization: `Bearer ${token}` }

  const currentUser = await fetch(`${baseUrl}/api/auth/me`, { headers })
  const protectedResponse = await fetch(`${baseUrl}/api/protected`, { headers })

  assert.equal(currentUser.status, 200)
  assert.deepEqual(await currentUser.json(), {
    user: { id: userId, name: user.name, email: user.email },
  })
  assert.equal(lookedUpUserId, userId)
  assert.equal(protectedResponse.status, 200)
  assert.deepEqual(await protectedResponse.json(), { userId })
})

test('auth middleware requires a JWT secret', () => {
  assert.throws(
    () => createRequireAuth(''),
    /JWT_SECRET is missing\. Set it in server\/.env\./,
  )
})
