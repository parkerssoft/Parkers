import 'dotenv/config'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const required = (name) => {
  const v = process.env[name]
  if (!v) throw new Error(`Missing required environment variable ${name} (see server/.env.example)`)
  return v
}

const isProd = process.env.NODE_ENV === 'production'

export const config = {
  isProd,
  port: Number(process.env.PORT || 4000),
  // How many proxies sit in front of the server (used to find the visitor's real address).
  // 1 = one reverse proxy (default). Netlify → Cloudflare Tunnel → server = 2.
  trustProxy: Number(process.env.TRUST_PROXY || 1),
  // Visitor IP behind Netlify + Cloudflare (see server/clientIp.js)
  netlifyProxySecret: process.env.NETLIFY_PROXY_SECRET || '',
  behindCloudflare: process.env.CLOUDFLARE === 'true',
  siteUrl: (process.env.SITE_URL || 'http://localhost:5173').replace(/\/$/, ''),
  // Extra origins allowed to call the API from a browser (comma-separated), e.g. a separate front-end domain
  corsOrigins: (process.env.CORS_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),

  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'parkers_website',
    // Local socket file (e.g. /var/run/mysqld/mysqld.sock on Ubuntu). When set it is used instead of
    // host/port; MySQL 8 then accepts its default password method without TLS.
    ...(process.env.DB_SOCKET ? { socketPath: process.env.DB_SOCKET } : {}),
  },

  jwtSecret: isProd ? required('JWT_SECRET') : process.env.JWT_SECRET || 'dev-only-secret-change-me',
  sessionHours: Number(process.env.SESSION_HOURS || 12),

  mail: {
    host: process.env.SMTP_HOST || 'smtp.zoho.in',
    port: Number(process.env.SMTP_PORT || 465),
    secure: (process.env.SMTP_SECURE || 'true') === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.MAIL_FROM || process.env.SMTP_USER || '',
    fromName: process.env.MAIL_FROM_NAME || 'Parker’s Consultings',
    notifyTo: (process.env.LEAD_NOTIFY_TO || 'info@parkersconsultings.com').split(',').map((s) => s.trim()).filter(Boolean),
  },

  uploadDir: path.resolve(process.env.UPLOAD_DIR || path.join(here, 'uploads')),
  distDir: path.resolve(here, '..', 'dist'),
}
