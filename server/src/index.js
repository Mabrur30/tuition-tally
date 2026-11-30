require('dotenv').config()

const express = require('express')
const mongoose = require('mongoose')

const app = express()
const port = Number(process.env.PORT || 5000)

app.use(express.json())

app.get('/api/health', (request, response) => {
  response.json({ status: 'ok', database: 'connected' })
})

async function start() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is missing. Configure it in server/.env.')
  }

  await mongoose.connect(process.env.MONGODB_URI)
  app.listen(port, () => {
    console.log(`TuitionTally API listening on http://localhost:${port}`)
  })
}

start().catch((error) => {
  console.error(`Unable to start the API: ${error.message}`)
  process.exitCode = 1
})
