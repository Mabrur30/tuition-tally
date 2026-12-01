require('dotenv').config()

const express = require('express')
const mongoose = require('mongoose')
const helmet = require('helmet')
const connectToDatabase = require('./db')
const { createRequireAuth } = require('./middleware/requireAuth')
const attendanceRoutes = require('./routes/attendance')
const { createAuthRouter } = require('./routes/auth')
const dueRoutes = require('./routes/due')
const paymentRoutes = require('./routes/payments')
const studentRoutes = require('./routes/students')
const User = require('./models/User')

const app = express()
const port = Number(process.env.PORT || 5000)
const allowedOrigins = new Set(
  (process.env.CLIENT_ORIGIN || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
)

if (app.get('env') === 'development') {
  allowedOrigins.add('http://localhost:5173')
}

app.set('trust proxy', 1)
app.use(helmet())
app.use((request, response, next) => {
  const origin = request.get('Origin')
  const isAllowedOrigin = origin && allowedOrigins.has(origin)

  if (isAllowedOrigin) {
    response.setHeader('Access-Control-Allow-Origin', origin)
    response.vary('Origin')
  }

  if (request.method === 'OPTIONS') {
    if (!isAllowedOrigin) {
      return response.sendStatus(403)
    }

    response.setHeader(
      'Access-Control-Allow-Methods',
      'GET,HEAD,POST,PUT,DELETE,OPTIONS',
    )
    response.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type,Authorization',
    )
    return response.sendStatus(204)
  }

  next()
})
app.use(express.json())

app.get('/health', (request, response) => {
  if (mongoose.connection.readyState !== 1) {
    return response.status(503).json({ ok: false, db: 'disconnected' })
  }

  response.json({ ok: true, db: 'connected' })
})

async function start() {
  const jwtSecret = process.env.JWT_SECRET
  if (!jwtSecret) {
    throw new Error('JWT_SECRET is missing. Set it in server/.env.')
  }

  const requireAuth = createRequireAuth(jwtSecret)
  app.use('/api/auth', createAuthRouter(User, { jwtSecret }))
  app.use('/api/attendance', requireAuth, attendanceRoutes)
  app.use('/api/due', requireAuth, dueRoutes)
  app.use('/api/payments', requireAuth, paymentRoutes)
  app.use('/api/students', requireAuth, studentRoutes)

  await connectToDatabase()
  console.log('Database connected')
  app.listen(port, () => {
    console.log(`Server listening on http://localhost:${port}`)
  })
}

start().catch((error) => {
  console.error(error.message)
  process.exit(1)
})
