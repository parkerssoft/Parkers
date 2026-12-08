import jwt from 'jsonwebtoken'
import { config } from './config.js'
import { one, query } from './db.js'
import { clientIp } from './util.js'

export const COOKIE = 'parkers_admin'

export function issueSession(res, user) {
  const token = jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret, { expiresIn: `${config.sessionHours}h` })
  res.cookie(COOKIE, token, {
    httpOnly: true,
    secure: config.isProd,
    sameSite: 'lax',
    maxAge: config.sessionHours * 3600 * 1000,
    path: '/',
  })
}

export function clearSession(res) {
  res.clearCookie(COOKIE, { path: '/' })
}

/** Requires a valid admin session; loads the user on req.user. */
export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.[COOKIE]
    if (!token) return res.status(401).json({ message: 'Please sign in.' })
    const payload = jwt.verify(token, config.jwtSecret)
    const user = await one('SELECT id, name, email, role, is_active FROM users WHERE id = ?', [payload.sub])
    if (!user || !user.is_active) return res.status(401).json({ message: 'Your account is inactive.' })
    req.user = user
    next()
  } catch {
    res.status(401).json({ message: 'Session expired. Please sign in again.' })
  }
}

export const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user?.role) ? next() : res.status(403).json({ message: 'You do not have permission for this action.' })

/**
 * CSRF protection for cookie-authenticated admin requests: state-changing requests must carry
 * the X-Requested-With header, which browsers never attach cross-site without a CORS preflight.
 */
export function requireAjaxHeader(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next()
  if (req.get('X-Requested-With') !== 'parkers-admin') return res.status(403).json({ message: 'Invalid request origin.' })
  next()
}

export async function logActivity(req, action, entity = null, entityId = null, details = null) {
  try {
    await query('INSERT INTO activity_log (user_id, action, entity, entity_id, details, ip) VALUES (?, ?, ?, ?, ?, ?)', [
      req.user?.id || null,
      action,
      entity,
      entityId,
      details ? String(details).slice(0, 1000) : null,
      clientIp(req),
    ])
  } catch (err) {
    console.error('activity log failed:', err.message)
  }
}
