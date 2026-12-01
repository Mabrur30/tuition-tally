require('dotenv').config()

const express = require('express')
const mongoose = require('mongoose')
const connectToDatabase = require('./db')
const attendanceRoutes = require('./routes/attendance')
const paymentRoutes = require('./routes/payments')
const studentRoutes = require('./routes/students')

const app = express()
const port = Number(process.env.PORT || 5000)

app.use(express.json())
app.use('/api/attendance', attendanceRoutes)
app.use('/api/payments', paymentRoutes)
app.use('/api/students', studentRoutes)

app.get('/health', (request, response) => {
  if (mongoose.connection.readyState !== 1) {
    return response.status(503).json({ ok: false, db: 'disconnected' })
  }

  response.json({ ok: true, db: 'connected' })
})

async function start() {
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
