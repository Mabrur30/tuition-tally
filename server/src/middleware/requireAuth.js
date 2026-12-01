const jwt = require('jsonwebtoken')

function createRequireAuth(jwtSecret) {
  if (!jwtSecret) {
    throw new Error('JWT_SECRET is missing. Set it in server/.env.')
  }

  return function requireAuth(request, response, next) {
    const authorization = request.get('authorization') ?? ''
    const match = /^Bearer\s+([^\s]+)$/i.exec(authorization)
    if (!match) {
      return response.status(401).json({ error: 'Authentication required.' })
    }

    let payload
    try {
      payload = jwt.verify(match[1], jwtSecret, { algorithms: ['HS256'] })
    } catch {
      return response.status(401).json({ error: 'Authentication required.' })
    }

    if (
      !payload ||
      typeof payload !== 'object' ||
      typeof payload.sub !== 'string'
    ) {
      return response.status(401).json({ error: 'Authentication required.' })
    }

    request.auth = { userId: payload.sub }
    return next()
  }
}

module.exports = { createRequireAuth }
