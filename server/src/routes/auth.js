const bcrypt = require('bcrypt')
const express = require('express')
const jwt = require('jsonwebtoken')
const rateLimit = require('express-rate-limit')
const User = require('../models/User')
const { createRequireAuth } = require('../middleware/requireAuth')
const { validateLogin, validateRegistration } = require('../validation/auth')

const INVALID_CREDENTIALS = 'Invalid email or password'
const BCRYPT_ROUNDS = 12

function createPublicUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
  }
}

function createToken(user, jwtSecret) {
  return jwt.sign({ sub: String(user._id) }, jwtSecret, { expiresIn: '8h' })
}

function createAuthRouter(UserModel = User, { jwtSecret } = {}) {
  const secret = jwtSecret ?? process.env.JWT_SECRET
  const requireAuth = createRequireAuth(secret)
  const router = express.Router()
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (request, response) => {
      response.status(429).json({
        error: 'Too many authentication attempts. Try again later.',
      })
    },
  })

  router.post('/register', authLimiter, async (request, response) => {
    const { errors, value } = validateRegistration(request.body)
    if (Object.keys(errors).length > 0) {
      return response
        .status(400)
        .json({ error: Object.values(errors).join(' ') })
    }

    if (await UserModel.findOne({ email: value.email })) {
      return response
        .status(409)
        .json({ error: 'Email is already registered.' })
    }

    const passwordHash = await bcrypt.hash(value.password, BCRYPT_ROUNDS)
    let user
    try {
      user = await UserModel.create({
        name: value.name,
        email: value.email,
        passwordHash,
      })
    } catch (error) {
      if (error?.code === 11000) {
        return response
          .status(409)
          .json({ error: 'Email is already registered.' })
      }
      throw error
    }

    response.status(201).json({
      token: createToken(user, secret),
      user: createPublicUser(user),
    })
  })

  router.post('/login', authLimiter, async (request, response) => {
    const { errors, value } = validateLogin(request.body)
    if (Object.keys(errors).length > 0) {
      return response
        .status(400)
        .json({ error: Object.values(errors).join(' ') })
    }

    const userQuery = UserModel.findOne({ email: value.email })
    const passwordQuery =
      typeof userQuery?.select === 'function'
        ? userQuery.select('+passwordHash')
        : userQuery
    const user = await passwordQuery
    const passwordMatches =
      user &&
      typeof user.passwordHash === 'string' &&
      (await bcrypt.compare(value.password, user.passwordHash))

    if (!passwordMatches) {
      return response.status(401).json({ error: INVALID_CREDENTIALS })
    }

    response.json({
      token: createToken(user, secret),
      user: createPublicUser(user),
    })
  })

  router.get('/me', requireAuth, async (request, response) => {
    const user = await UserModel.findById(request.auth.userId)
    if (!user) {
      return response.status(401).json({ error: 'Authentication required.' })
    }

    response.json({ user: createPublicUser(user) })
  })

  return router
}

module.exports = { createAuthRouter, INVALID_CREDENTIALS }
