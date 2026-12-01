const assert = require('node:assert/strict')
const { test } = require('node:test')
const mongoose = require('mongoose')
const connectToDatabase = require('../src/db')

function restoreMongoUri(testContext) {
  const previousUri = process.env.MONGODB_URI
  testContext.after(() => {
    if (previousUri === undefined) {
      delete process.env.MONGODB_URI
    } else {
      process.env.MONGODB_URI = previousUri
    }
  })
}

test('requires MONGODB_URI', async (testContext) => {
  restoreMongoUri(testContext)
  delete process.env.MONGODB_URI

  await assert.rejects(connectToDatabase(), {
    message: 'MONGODB_URI is missing. Set it in server/.env.',
  })
})

test('connects using MONGODB_URI', async (testContext) => {
  restoreMongoUri(testContext)
  const uri = 'mongodb://example.invalid/tuition-tally'
  process.env.MONGODB_URI = uri
  const connect = testContext.mock.method(
    mongoose,
    'connect',
    async (configuredUri) => {
      assert.equal(configuredUri, uri)
    },
  )

  await connectToDatabase()

  assert.equal(connect.mock.callCount(), 1)
})

test('does not expose the URI when the connection fails', async (testContext) => {
  restoreMongoUri(testContext)
  const uri = 'mongodb://private.example/tuition-tally'
  process.env.MONGODB_URI = uri
  testContext.mock.method(mongoose, 'connect', async () => {
    const error = new Error(
      `DNS lookup failed for ${uri}; password=example-secret\nextra detail`,
    )
    error.name = 'MongoServerSelectionError'
    error.code = 'ENOTFOUND'
    throw error
  })

  await assert.rejects(connectToDatabase(), {
    message:
      'MongoServerSelectionError | ENOTFOUND | DNS lookup failed for [REDACTED_URI]; password=[REDACTED]',
  })
})
