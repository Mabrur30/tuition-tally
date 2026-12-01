const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MAX_BCRYPT_PASSWORD_BYTES = 72

function validateCredentials(input, requireName) {
  const data =
    input && typeof input === 'object' && !Array.isArray(input) ? input : {}
  const errors = {}
  const name = typeof data.name === 'string' ? data.name.trim() : ''
  const email =
    typeof data.email === 'string' ? data.email.trim().toLowerCase() : ''
  const password = typeof data.password === 'string' ? data.password : ''

  if (requireName && (!name || name.length > 100)) {
    errors.name = 'Name is required and must be 100 characters or fewer.'
  }
  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    errors.email = 'Enter a valid email address.'
  }
  const passwordBytes = Buffer.byteLength(password, 'utf8')
  if (passwordBytes < 8 || passwordBytes > MAX_BCRYPT_PASSWORD_BYTES) {
    errors.password = 'Password must be between 8 and 72 bytes.'
  }

  return {
    errors,
    value: { name, email, password },
  }
}

function validateRegistration(input) {
  return validateCredentials(input, true)
}

function validateLogin(input) {
  return validateCredentials(input, false)
}

module.exports = { validateLogin, validateRegistration }
