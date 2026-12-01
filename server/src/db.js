const mongoose = require('mongoose')

function sanitizeErrorMessage(message) {
  const firstLine = String(message ?? 'Unknown MongoDB error').split(
    /\r?\n/,
    1,
  )[0]

  return firstLine
    .replace(/\b[a-z][a-z\d+.-]*:\/\/[^\s,;]+/gi, '[REDACTED_URI]')
    .replace(
      /\b(password|passwd|pwd)\b\s*[:=]\s*(?:"[^"]*"|'[^']*'|[^\s,;]+)/gi,
      '$1=[REDACTED]',
    )
}

function formatConnectionError(error) {
  const name =
    typeof error?.name === 'string' && /^[A-Za-z][A-Za-z\d]*$/.test(error.name)
      ? error.name
      : 'Error'
  const codeValue = error?.code == null ? '' : String(error.code)
  const code = /^[A-Za-z\d_.-]+$/.test(codeValue) ? codeValue : 'UNKNOWN'

  return `${name} | ${code} | ${sanitizeErrorMessage(error?.message)}`
}

async function connectToDatabase() {
  const uri = process.env.MONGODB_URI
  if (!uri) {
    throw new Error('MONGODB_URI is missing. Set it in server/.env.')
  }

  try {
    await mongoose.connect(uri)
  } catch (error) {
    throw new Error(formatConnectionError(error))
  }
}

module.exports = connectToDatabase
