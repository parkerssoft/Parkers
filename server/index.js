// Parker's website server: public API, admin API, uploads and the built React site (with per-page SEO tags).
// Start: npm start (production) · npm run dev:api (development, with Vite on :5173 proxying /api)
import fs from 'node:fs'
import path from 'node:path'
import express from 'express'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import { config } from './config.js'
import { one, pool, query } from './db.js'
import { publicRouter } from './routes/public.js'
import { adminRouter } from './routes/admin.js'
import { escapeHtml } from './util.js'
import { legacyRedirects } from './redirects.js'
import { PAGE_SEO, SITE_URL } from '../src/seo.js'
import { findProduct, getActiveProducts } from './products.js'
import { resolveClientIp } from './clientIp.js'

const app = express()
app.set('trust proxy', config.trustProxy) // proxies in front (TRUST_PROXY): real visitor IP for rate limits + secure cookies
app.disable('x-powered-by')
app.use(resolveClientIp) // real visitor IP behind Netlify / Cloudflare, before any rate limit

app.use(
  helmet({
    // The site embeds YouTube, Google Fonts and inline styles; a strict CSP would need a nonce-based setup.
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  }),
)
// Old WordPress URLs → new pages (301), and one canonical form per page (no trailing slash)
app.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next()
  if (req.path.startsWith('/api/') || req.path.startsWith('/assets/') || req.path.startsWith('/uploads/')) return next()
  const clean = req.path.length > 1 ? req.path.replace(/\/+$/, '') : req.path
  const qs = req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : ''
  const target = legacyRedirects[clean.toLowerCase()] || (clean !== req.path ? clean : null)
  if (target) return res.redirect(301, target + qs)
  next()
})

app.use(express.json({ limit: '1mb' }))
app.use(cookieParser())

// CORS only for explicitly allowed origins (not needed when the site and API share a domain)
app.use('/api', (req, res, next) => {
  const origin = req.get('origin')
  if (origin && config.corsOrigins.includes(origin)) {
    res.set('Access-Control-Allow-Origin', origin)
    res.set('Vary', 'Origin')
    res.set('Access-Control-Allow-Headers', 'Content-Type')
    res.set('Access-Control-Allow-Methods', 'GET,POST')
    if (req.method === 'OPTIONS') return res.sendStatus(204)
  }
  next()
})

app.get('/api/health', async (req, res) => {
  try {
    await one('SELECT 1 AS ok')
    res.json({ ok: true, db: true })
  } catch {
    res.status(503).json({ ok: false, db: false })
  }
})
app.use('/api/admin', adminRouter)
app.use('/api', publicRouter)
app.use('/api', (req, res) => res.status(404).json({ message: 'Not found.' }))

app.use('/uploads', express.static(config.uploadDir, { maxAge: '30d', fallthrough: false }))

// Live sitemap: all pages plus every published blog article
app.get('/sitemap.xml', async (req, res, next) => {
  try {
    const low = new Set(['/privacy-policy', '/grievance-redressal-mechanism'])
    const pages = [...Object.keys(PAGE_SEO), ...(await getActiveProducts()).map((p) => p.slug)]
    const posts = await query("SELECT slug, updated_at FROM posts WHERE status = 'published' AND published_at <= UTC_TIMESTAMP() ORDER BY published_at DESC")
    const url = (loc, priority, lastmod) =>
      `  <url><loc>${escapeHtml(SITE_URL + loc)}</loc>${lastmod ? `<lastmod>${new Date(lastmod).toISOString().slice(0, 10)}</lastmod>` : ''}<priority>${priority}</priority></url>`
    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...[...new Set(pages)].map((p) => url(p, p === '/' ? '1.0' : low.has(p) ? '0.3' : '0.8')),
      ...posts.map((p) => url(`/blog/${p.slug}`, '0.6', p.updated_at)),
      '</urlset>',
    ].join('\n')
    res.type('application/xml').set('Cache-Control', 'public, max-age=3600').send(xml)
  } catch (err) {
    next(err)
  }
})

// ---- Built website ----
const indexPath = path.join(config.distDir, 'index.html')
if (fs.existsSync(indexPath)) {
  const template = fs.readFileSync(indexPath, 'utf8')
  app.use(express.static(config.distDir, { index: false, maxAge: '1h', setHeaders: (res, file) => {
    if (file.includes(`${path.sep}assets${path.sep}`)) res.set('Cache-Control', 'public, max-age=31536000, immutable')
    // Bank & insurer logos rarely change: 30 days
    else if (/[\\/](partner-logos|insurance_logo)[\\/]/.test(file)) res.set('Cache-Control', 'public, max-age=2592000')
  } }))

  const render = (meta) => {
    const url = `${SITE_URL}${meta.path}`
    const tags = [
      `<title>${escapeHtml(meta.title)}</title>`,
      `<meta name="description" content="${escapeHtml(meta.description)}" />`,
      `<link rel="canonical" href="${escapeHtml(url)}" />`,
      `<meta property="og:type" content="${meta.type || 'website'}" />`,
      `<meta property="og:site_name" content="Parker’s Consulting &amp; Ventures Pvt Ltd" />`,
      `<meta property="og:title" content="${escapeHtml(meta.title)}" />`,
      `<meta property="og:description" content="${escapeHtml(meta.description)}" />`,
      `<meta property="og:url" content="${escapeHtml(url)}" />`,
      meta.image ? `<meta property="og:image" content="${escapeHtml(meta.image.startsWith('http') ? meta.image : SITE_URL + meta.image)}" />` : '',
      `<meta name="twitter:card" content="${meta.image ? 'summary_large_image' : 'summary'}" />`,
      meta.noindex ? '<meta name="robots" content="noindex" />' : '',
    ].filter(Boolean).join('\n    ')
    return template
      .replace(/<title>[\s\S]*?<\/title>/, '')
      .replace(/<meta name="description"[^>]*>/, '')
      .replace('</head>', `    ${tags}\n  </head>`)
  }

  app.get('*', async (req, res, next) => {
    try {
      const p = req.path.replace(/\/+$/, '') || '/'
      let meta = null
      let status = 200
      const category = /^\/[a-z0-9-]+$/.test(p) && !PAGE_SEO[p] ? await findProduct(p.slice(1)) : null
      if (category) meta = { ...category.seo }
      else if (PAGE_SEO[p]) meta = { ...PAGE_SEO[p] }
      else if (p.startsWith('/blog/')) {
        const post = await one(
          "SELECT title, excerpt, seo_title, seo_description, cover_image FROM posts WHERE slug = ? AND status = 'published' AND published_at <= UTC_TIMESTAMP()",
          [p.slice(6)],
        )
        if (post) meta = { title: post.seo_title || `${post.title} | Parker’s Journal`, description: post.seo_description || post.excerpt || '', image: post.cover_image, type: 'article' }
      } else if (p.startsWith('/admin')) {
        meta = { title: 'Admin | Parker’s', description: 'Parker’s admin portal', noindex: true }
      }
      if (!meta) {
        meta = { ...PAGE_SEO['/'], title: 'Page not found | Parker’s', noindex: true }
        status = 404
      }
      res.status(status).set('Cache-Control', 'no-cache').type('html').send(render({ ...meta, path: p === '/' ? '/' : p }))
    } catch (err) {
      next(err)
    }
  })
} else {
  app.get('/', (req, res) => res.send('API running. Build the website with "npm run build" to serve it from here, or use the Vite dev server.'))
}

// ---- Errors ----
app.use((err, req, res, _next) => {
  console.error(err)
  if (res.headersSent) return
  res.status(500).json({ message: 'Something went wrong on our side. Please try again.' })
})

const server = app.listen(config.port, () => {
  console.log(`Parker’s server listening on http://localhost:${config.port}`)
})

const shutdown = () => server.close(() => pool.end().finally(() => process.exit(0)))
process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
