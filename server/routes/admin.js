import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import express from 'express'
import rateLimit from 'express-rate-limit'
import bcrypt from 'bcryptjs'
import multer from 'multer'
import { z } from 'zod'
import { config } from '../config.js'
import { one, query } from '../db.js'
import { clearSession, issueSession, logActivity, requireAjaxHeader, requireAuth, requireRole } from '../auth.js'
import { mailEnabled, sendLeadNotification, verifyMailer } from '../mailer.js'
import { excerptFrom, readMinutes, renderMarkdown, slugify } from '../util.js'
import { getSiteSettings, saveSiteSettings } from '../settings.js'
import { invalidateProducts, productFromRow } from '../products.js'
import { legacyRedirects } from '../redirects.js'
import { PRODUCT_GROUPS, PRODUCT_ICONS, RESERVED_SLUGS } from '../../src/data/productCatalog.js'
import { RESOURCE_STYLES, THUMBNAIL_STYLE, parseYouTube } from '../../src/data/resourceStyles.js'

export const adminRouter = express.Router()
adminRouter.use(requireAjaxHeader)

const bad = (res, message, status = 422) => res.status(status).json({ message })
const validate = (schema, body) => {
  const r = schema.safeParse(body || {})
  return r.success ? { data: r.data } : { error: r.error.issues[0]?.message || 'Invalid input.' }
}
const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next)

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, message: { message: 'Too many sign-in attempts. Try again in 15 minutes.' } })

adminRouter.post('/auth/login', loginLimiter, wrap(async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase()
  const password = String(req.body?.password || '')
  const user = await one('SELECT * FROM users WHERE email = ?', [email])
  const ok = user && user.is_active && (await bcrypt.compare(password, user.password_hash))
  if (!ok) return bad(res, 'Incorrect email or password.', 401)
  await query('UPDATE users SET last_login_at = UTC_TIMESTAMP() WHERE id = ?', [user.id])
  issueSession(res, user)
  req.user = user
  await logActivity(req, 'login', 'user', user.id)
  res.json({ id: user.id, name: user.name, email: user.email, role: user.role })
}))

adminRouter.post('/auth/logout', (req, res) => {
  clearSession(res)
  res.json({ ok: true })
})

adminRouter.use(requireAuth)

adminRouter.get('/auth/me', (req, res) => {
  const { id, name, email, role } = req.user
  res.json({ id, name, email, role })
})

adminRouter.post('/auth/password', wrap(async (req, res) => {
  const { current, next: newPassword } = req.body || {}
  if (!newPassword || String(newPassword).length < 10) return bad(res, 'New password must be at least 10 characters.')
  const user = await one('SELECT password_hash FROM users WHERE id = ?', [req.user.id])
  if (!(await bcrypt.compare(String(current || ''), user.password_hash))) return bad(res, 'Current password is incorrect.')
  await query('UPDATE users SET password_hash = ? WHERE id = ?', [await bcrypt.hash(String(newPassword), 12), req.user.id])
  await logActivity(req, 'password_change', 'user', req.user.id)
  res.json({ ok: true })
}))

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------
// Website visitors (see POST /api/track). Days are in Indian time.
const IST_TODAY = 'DATE(UTC_TIMESTAMP() + INTERVAL 330 MINUTE)'
async function visitorStats() {
  const [today] = await query(`SELECT DATE_FORMAT(${IST_TODAY}, '%Y-%m-%d') AS d`)
  const [t] = await query(`
    SELECT
      COUNT(DISTINCT CASE WHEN day = ${IST_TODAY} THEN visitor_id END) AS today,
      SUM(CASE WHEN day = ${IST_TODAY} THEN views ELSE 0 END) AS today_views,
      COUNT(DISTINCT CASE WHEN day >= DATE_FORMAT(${IST_TODAY}, '%Y-%m-01') THEN visitor_id END) AS month,
      SUM(CASE WHEN day >= DATE_FORMAT(${IST_TODAY}, '%Y-%m-01') THEN views ELSE 0 END) AS month_views,
      COUNT(DISTINCT visitor_id) AS year,
      SUM(views) AS year_views
    FROM site_visits WHERE day >= DATE_FORMAT(${IST_TODAY}, '%Y-01-01')`)
  const [{ all_time }] = await query('SELECT COUNT(DISTINCT visitor_id) AS all_time FROM site_visits')
  const [{ month_leads }] = await query(
    `SELECT COUNT(*) AS month_leads FROM leads WHERE created_at + INTERVAL 330 MINUTE >= DATE_FORMAT(${IST_TODAY}, '%Y-%m-01')`,
  )
  const rows = await query(
    `SELECT DATE_FORMAT(day, '%Y-%m-%d') AS day, COUNT(*) AS n FROM site_visits WHERE day >= ${IST_TODAY} - INTERVAL 13 DAY GROUP BY day`,
  )
  const sources = await query(
    `SELECT COALESCE(source, 'Direct') AS label, COUNT(*) AS n FROM site_visits WHERE day >= ${IST_TODAY} - INTERVAL 29 DAY GROUP BY label ORDER BY n DESC LIMIT 8`,
  )
  const pages = await query(
    `SELECT landing_page AS label, COUNT(*) AS n FROM site_visits WHERE day >= ${IST_TODAY} - INTERVAL 29 DAY AND landing_page IS NOT NULL GROUP BY label ORDER BY n DESC LIMIT 8`,
  )
  const days = []
  const base = new Date(`${today.d}T00:00:00Z`)
  for (let i = 13; i >= 0; i--) {
    const key = new Date(base.getTime() - i * 86400000).toISOString().slice(0, 10)
    days.push({ day: key, n: Number(rows.find((r) => r.day === key)?.n || 0) })
  }
  const n = (v) => Number(v || 0)
  return {
    today: n(t.today), todayViews: n(t.today_views), month: n(t.month), monthViews: n(t.month_views),
    year: n(t.year), yearViews: n(t.year_views), allTime: n(all_time), monthLeads: n(month_leads),
    days, sources: sources.map((s) => ({ label: s.label, n: Number(s.n) })), pages: pages.map((p) => ({ label: p.label, n: Number(p.n) })),
  }
}

adminRouter.get('/dashboard', wrap(async (req, res) => {
  const [counts] = await query(`
    SELECT
      COUNT(*) AS total,
      SUM(created_at >= UTC_DATE()) AS today,
      SUM(created_at >= UTC_TIMESTAMP() - INTERVAL 7 DAY) AS last7,
      SUM(created_at >= UTC_TIMESTAMP() - INTERVAL 30 DAY) AS last30,
      SUM(status = 'new') AS open_new,
      SUM(status = 'converted') AS converted,
      SUM(email_status = 'failed') AS email_failed
    FROM leads`)
  const byStatus = await query('SELECT status, COUNT(*) AS n FROM leads GROUP BY status')
  const byProduct = await query(
    "SELECT COALESCE(product, 'Not specified') AS label, COUNT(*) AS n FROM leads WHERE created_at >= UTC_TIMESTAMP() - INTERVAL 30 DAY GROUP BY label ORDER BY n DESC LIMIT 8",
  )
  const bySource = await query(
    "SELECT source AS label, COUNT(*) AS n FROM leads WHERE created_at >= UTC_TIMESTAMP() - INTERVAL 30 DAY GROUP BY source ORDER BY n DESC",
  )
  const daily = await query(
    'SELECT DATE(created_at) AS day, COUNT(*) AS n FROM leads WHERE created_at >= UTC_DATE() - INTERVAL 13 DAY GROUP BY day ORDER BY day',
  )
  const recent = await query('SELECT id, name, phone, product, city, status, created_at FROM leads ORDER BY id DESC LIMIT 6')
  const [posts] = await query("SELECT SUM(status='published') AS published, SUM(status='draft') AS drafts FROM posts")
  const num = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Number(v || 0)]))
  res.json({ counts: num(counts), byStatus, byProduct, bySource, daily, recent, posts: num(posts), mailEnabled, visitors: await visitorStats() })
}))

// ---------------------------------------------------------------------------
// Leads
// ---------------------------------------------------------------------------
const LEAD_STATUSES = ['new', 'contacted', 'in_progress', 'converted', 'closed', 'spam']

function leadFilters(q) {
  const where = []
  const params = []
  if (q.status && LEAD_STATUSES.includes(q.status)) {
    where.push('l.status = ?')
    params.push(q.status)
  }
  if (q.product) {
    where.push('l.product = ?')
    params.push(String(q.product))
  }
  if (q.source) {
    where.push('l.source = ?')
    params.push(String(q.source))
  }
  if (q.from) {
    where.push('l.created_at >= ?')
    params.push(`${q.from} 00:00:00`)
  }
  if (q.to) {
    where.push('l.created_at <= ?')
    params.push(`${q.to} 23:59:59`)
  }
  if (q.q) {
    where.push('(l.name LIKE ? OR l.phone LIKE ? OR l.city LIKE ? OR l.email LIKE ?)')
    const like = `%${String(q.q).trim()}%`
    params.push(like, like, like, like)
  }
  return { sql: where.length ? `WHERE ${where.join(' AND ')}` : '', params }
}

adminRouter.get('/leads', wrap(async (req, res) => {
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25))
  const page = Math.max(1, Number(req.query.page) || 1)
  const { sql, params } = leadFilters(req.query)
  const [{ total }] = await query(`SELECT COUNT(*) AS total FROM leads l ${sql}`, params)
  const leads = await query(
    `SELECT l.id, l.name, l.phone, l.email, l.product, l.city, l.source, l.page, l.status, l.email_status, l.created_at, u.name AS assigned_name
     FROM leads l LEFT JOIN users u ON u.id = l.assigned_to ${sql} ORDER BY l.id DESC LIMIT ? OFFSET ?`,
    [...params, limit, (page - 1) * limit],
  )
  const products = await query('SELECT DISTINCT product FROM leads WHERE product IS NOT NULL ORDER BY product')
  const sources = await query('SELECT DISTINCT source FROM leads ORDER BY source')
  res.json({ leads, total, page, pages: Math.ceil(total / limit), products: products.map((p) => p.product), sources: sources.map((s) => s.source) })
}))

adminRouter.get('/leads/export.csv', wrap(async (req, res) => {
  const { sql, params } = leadFilters(req.query)
  const rows = await query(
    `SELECT l.id, l.created_at, l.name, l.phone, l.email, l.product, l.city, l.amount, l.message, l.status, l.source, l.page,
            l.utm_source, l.utm_medium, l.utm_campaign, u.name AS assigned_to
     FROM leads l LEFT JOIN users u ON u.id = l.assigned_to ${sql} ORDER BY l.id DESC LIMIT 20000`,
    params,
  )
  const cols = ['id', 'created_at', 'name', 'phone', 'email', 'product', 'city', 'amount', 'message', 'status', 'source', 'page', 'utm_source', 'utm_medium', 'utm_campaign', 'assigned_to']
  const cell = (v) => {
    if (v == null) return ''
    let s = v instanceof Date ? v.toISOString() : String(v)
    if (/^[=+\-@]/.test(s)) s = `'${s}` // prevent spreadsheet formula injection
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const csv = [cols.join(','), ...rows.map((r) => cols.map((c) => cell(r[c])).join(','))].join('\n')
  await logActivity(req, 'leads_export', 'lead', null, `${rows.length} rows`)
  res.set('Content-Type', 'text/csv; charset=utf-8')
  res.set('Content-Disposition', `attachment; filename="parkers-leads-${new Date().toISOString().slice(0, 10)}.csv"`)
  res.send(`﻿${csv}`)
}))

adminRouter.get('/leads/:id', wrap(async (req, res) => {
  const lead = await one('SELECT l.*, u.name AS assigned_name FROM leads l LEFT JOIN users u ON u.id = l.assigned_to WHERE l.id = ?', [req.params.id])
  if (!lead) return bad(res, 'Lead not found.', 404)
  const notes = await query(
    'SELECT n.id, n.note, n.created_at, u.name AS author FROM lead_notes n LEFT JOIN users u ON u.id = n.user_id WHERE n.lead_id = ? ORDER BY n.id DESC',
    [lead.id],
  )
  res.json({ ...lead, notes })
}))

adminRouter.patch('/leads/:id', wrap(async (req, res) => {
  const { data, error } = validate(
    z.object({ status: z.enum(LEAD_STATUSES).optional(), assigned_to: z.number().int().positive().nullable().optional() }),
    req.body,
  )
  if (error) return bad(res, error)
  const lead = await one('SELECT id, status FROM leads WHERE id = ?', [req.params.id])
  if (!lead) return bad(res, 'Lead not found.', 404)
  const sets = []
  const params = []
  if (data.status) {
    sets.push('status = ?')
    params.push(data.status)
  }
  if (data.assigned_to !== undefined) {
    sets.push('assigned_to = ?')
    params.push(data.assigned_to)
  }
  if (!sets.length) return res.json({ ok: true })
  await query(`UPDATE leads SET ${sets.join(', ')} WHERE id = ?`, [...params, lead.id])
  if (data.status && data.status !== lead.status) {
    await query('INSERT INTO lead_notes (lead_id, user_id, note) VALUES (?, ?, ?)', [lead.id, req.user.id, `Status changed: ${lead.status} → ${data.status}`])
  }
  await logActivity(req, 'lead_update', 'lead', lead.id, JSON.stringify(data))
  res.json({ ok: true })
}))

adminRouter.post('/leads/:id/notes', wrap(async (req, res) => {
  const note = String(req.body?.note || '').trim()
  if (!note) return bad(res, 'Note cannot be empty.')
  const lead = await one('SELECT id FROM leads WHERE id = ?', [req.params.id])
  if (!lead) return bad(res, 'Lead not found.', 404)
  await query('INSERT INTO lead_notes (lead_id, user_id, note) VALUES (?, ?, ?)', [lead.id, req.user.id, note.slice(0, 4000)])
  await logActivity(req, 'lead_note', 'lead', lead.id)
  res.status(201).json({ ok: true })
}))

adminRouter.post('/leads/:id/resend-email', wrap(async (req, res) => {
  const lead = await one('SELECT * FROM leads WHERE id = ?', [req.params.id])
  if (!lead) return bad(res, 'Lead not found.', 404)
  try {
    const status = await sendLeadNotification(lead)
    await query('UPDATE leads SET email_status = ?, email_error = NULL WHERE id = ?', [status, lead.id])
    res.json({ ok: true, status })
  } catch (err) {
    await query('UPDATE leads SET email_status = ?, email_error = ? WHERE id = ?', ['failed', err.message.slice(0, 500), lead.id])
    bad(res, `Email failed: ${err.message}`, 502)
  }
}))

adminRouter.delete('/leads/:id', requireRole('admin'), wrap(async (req, res) => {
  await query('DELETE FROM leads WHERE id = ?', [req.params.id])
  await logActivity(req, 'lead_delete', 'lead', Number(req.params.id))
  res.json({ ok: true })
}))

// ---------------------------------------------------------------------------
// Uploads (blog images)
// ---------------------------------------------------------------------------
fs.mkdirSync(config.uploadDir, { recursive: true })
const IMAGE_TYPES = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' }
const upload = multer({
  storage: multer.diskStorage({
    destination: config.uploadDir,
    filename: (req, file, cb) => cb(null, `${Date.now()}-${crypto.randomBytes(5).toString('hex')}${IMAGE_TYPES[file.mimetype]}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, Boolean(IMAGE_TYPES[file.mimetype])),
})

adminRouter.post('/uploads', (req, res, next) => {
  upload.single('file')(req, res, async (err) => {
    if (err) return bad(res, err.code === 'LIMIT_FILE_SIZE' ? 'Image must be under 5 MB.' : err.message)
    if (!req.file) return bad(res, 'Upload a JPG, PNG, WebP or GIF image.')
    await logActivity(req, 'upload', 'file', null, req.file.filename)
    res.status(201).json({ url: `/uploads/${req.file.filename}` })
  })
})

// ---------------------------------------------------------------------------
// Blog posts
// ---------------------------------------------------------------------------
const postSchema = z.object({
  title: z.string().trim().min(3, 'Title is required.').max(200),
  slug: z.string().trim().max(200).optional(),
  content_md: z.string().min(1, 'Write some content.').max(200000),
  excerpt: z.string().trim().max(400).optional(),
  cover_image: z.string().trim().max(300).optional().nullable(),
  category: z.string().trim().max(80).optional().nullable(),
  tags: z.string().trim().max(300).optional().nullable(),
  seo_title: z.string().trim().max(200).optional().nullable(),
  seo_description: z.string().trim().max(320).optional().nullable(),
  status: z.enum(['draft', 'published']),
  published_at: z.string().optional().nullable(),
})

async function uniqueSlug(base, excludeId = 0) {
  let slug = slugify(base)
  let n = 1
  while (await one('SELECT id FROM posts WHERE slug = ? AND id <> ?', [slug, excludeId])) slug = `${slugify(base)}-${++n}`
  return slug
}

function postValues(data) {
  return {
    excerpt: data.excerpt || excerptFrom(data.content_md),
    content_html: renderMarkdown(data.content_md),
    read_minutes: readMinutes(data.content_md),
    published_at: data.status === 'published' ? (data.published_at ? new Date(data.published_at) : new Date()) : data.published_at ? new Date(data.published_at) : null,
  }
}

adminRouter.get('/posts', wrap(async (req, res) => {
  const posts = await query(
    'SELECT p.id, p.title, p.slug, p.category, p.status, p.published_at, p.updated_at, u.name AS author FROM posts p LEFT JOIN users u ON u.id = p.author_id ORDER BY p.updated_at DESC',
  )
  res.json(posts)
}))

adminRouter.get('/posts/:id', wrap(async (req, res) => {
  const post = await one('SELECT * FROM posts WHERE id = ?', [req.params.id])
  if (!post) return bad(res, 'Post not found.', 404)
  res.json(post)
}))

adminRouter.post('/posts/preview', (req, res) => res.json({ html: renderMarkdown(String(req.body?.content_md || '')) }))

adminRouter.post('/posts', wrap(async (req, res) => {
  const { data, error } = validate(postSchema, req.body)
  if (error) return bad(res, error)
  const v = postValues(data)
  const slug = await uniqueSlug(data.slug || data.title)
  const result = await query(
    `INSERT INTO posts (title, slug, excerpt, content_md, content_html, cover_image, category, tags, read_minutes, seo_title, seo_description, status, published_at, author_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [data.title, slug, v.excerpt, data.content_md, v.content_html, data.cover_image || null, data.category || null, data.tags || null, v.read_minutes,
      data.seo_title || null, data.seo_description || null, data.status, v.published_at, req.user.id],
  )
  await logActivity(req, data.status === 'published' ? 'post_publish' : 'post_create', 'post', result.insertId, data.title)
  res.status(201).json({ id: result.insertId, slug })
}))

adminRouter.put('/posts/:id', wrap(async (req, res) => {
  const { data, error } = validate(postSchema, req.body)
  if (error) return bad(res, error)
  const existing = await one('SELECT id, status FROM posts WHERE id = ?', [req.params.id])
  if (!existing) return bad(res, 'Post not found.', 404)
  const v = postValues(data)
  const slug = await uniqueSlug(data.slug || data.title, existing.id)
  await query(
    `UPDATE posts SET title=?, slug=?, excerpt=?, content_md=?, content_html=?, cover_image=?, category=?, tags=?, read_minutes=?,
       seo_title=?, seo_description=?, status=?, published_at=? WHERE id=?`,
    [data.title, slug, v.excerpt, data.content_md, v.content_html, data.cover_image || null, data.category || null, data.tags || null, v.read_minutes,
      data.seo_title || null, data.seo_description || null, data.status, v.published_at, existing.id],
  )
  const action = existing.status !== 'published' && data.status === 'published' ? 'post_publish' : 'post_update'
  await logActivity(req, action, 'post', existing.id, data.title)
  res.json({ id: existing.id, slug })
}))

adminRouter.delete('/posts/:id', requireRole('admin'), wrap(async (req, res) => {
  const post = await one('SELECT title FROM posts WHERE id = ?', [req.params.id])
  await query('DELETE FROM posts WHERE id = ?', [req.params.id])
  await logActivity(req, 'post_delete', 'post', Number(req.params.id), post?.title)
  res.json({ ok: true })
}))

// ---------------------------------------------------------------------------
// Social & resources section
// ---------------------------------------------------------------------------
const resourceSchema = z.object({
  tab: z.enum(['video', 'posts', 'articles', 'calculators']),
  tag: z.string().trim().max(60).optional().nullable(),
  title: z.string().trim().min(3, 'Title is required.').max(200),
  description: z.string().trim().max(500).optional().nullable(),
  meta: z.string().trim().max(120).optional().nullable(),
  views: z.string().trim().max(60).optional().nullable(),
  button_text: z.string().trim().max(40).optional().nullable(),
  youtube: z.string().trim().max(500).optional().nullable(),
  url: z.string().trim().max(500).optional().nullable(),
  style: z.enum([THUMBNAIL_STYLE, ...Object.keys(RESOURCE_STYLES)]).default('navy'),
  is_active: z.boolean().default(true),
})

function resourceValues(data) {
  let videoId = null
  let startAt = null
  if (data.tab === 'video' && data.youtube) {
    const yt = parseYouTube(data.youtube)
    if (!yt) return { error: 'That doesn’t look like a YouTube link. Paste the full video URL.' }
    videoId = yt.videoId
    startAt = yt.startAt
  }
  if (!videoId && !data.url) return { error: data.tab === 'video' ? 'Add a YouTube link (or a page URL).' : 'Add a link for this card.' }
  if (data.url && !/^(https?:\/\/|\/|#)/.test(data.url)) return { error: 'Links must start with https://, / or #.' }
  return { values: { videoId, startAt } }
}

adminRouter.get('/resources', wrap(async (req, res) => {
  res.json(await query('SELECT * FROM resources ORDER BY tab, sort_order, id'))
}))

adminRouter.post('/resources', wrap(async (req, res) => {
  const { data, error } = validate(resourceSchema, req.body)
  if (error) return bad(res, error)
  const r = resourceValues(data)
  if (r.error) return bad(res, r.error)
  const [{ next }] = await query('SELECT COALESCE(MAX(sort_order), 0) + 1 AS next FROM resources WHERE tab = ?', [data.tab])
  const result = await query(
    `INSERT INTO resources (tab, tag, title, description, meta, views, button_text, video_id, start_at, url, style, sort_order, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [data.tab, data.tag || null, data.title, data.description || null, data.meta || null, data.views || null, data.button_text || null,
      r.values.videoId, r.values.startAt, data.url || null, data.style, next, data.is_active ? 1 : 0],
  )
  await logActivity(req, 'resource_create', 'resource', result.insertId, data.title)
  res.status(201).json({ id: result.insertId })
}))

adminRouter.put('/resources/:id', wrap(async (req, res) => {
  const { data, error } = validate(resourceSchema, req.body)
  if (error) return bad(res, error)
  const r = resourceValues(data)
  if (r.error) return bad(res, r.error)
  await query(
    `UPDATE resources SET tab=?, tag=?, title=?, description=?, meta=?, views=?, button_text=?, video_id=?, start_at=?, url=?, style=?, is_active=? WHERE id=?`,
    [data.tab, data.tag || null, data.title, data.description || null, data.meta || null, data.views || null, data.button_text || null,
      r.values.videoId, r.values.startAt, data.url || null, data.style, data.is_active ? 1 : 0, req.params.id],
  )
  await logActivity(req, 'resource_update', 'resource', Number(req.params.id), data.title)
  res.json({ ok: true })
}))

adminRouter.post('/resources/reorder', wrap(async (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(Number).filter(Boolean) : []
  for (const [i, id] of ids.entries()) await query('UPDATE resources SET sort_order = ? WHERE id = ?', [i, id])
  await logActivity(req, 'resource_reorder', 'resource', null, ids.join(','))
  res.json({ ok: true })
}))

adminRouter.delete('/resources/:id', wrap(async (req, res) => {
  const r = await one('SELECT title FROM resources WHERE id = ?', [req.params.id])
  await query('DELETE FROM resources WHERE id = ?', [req.params.id])
  await logActivity(req, 'resource_delete', 'resource', Number(req.params.id), r?.title)
  res.json({ ok: true })
}))

// ---------------------------------------------------------------------------
// "Live Update" ticker messages
// ---------------------------------------------------------------------------
const announcementSchema = z.object({
  text: z.string().trim().min(3, 'Write the message.').max(200, 'Keep the message under 200 characters.'),
  url: z.string().trim().max(500).optional().nullable().transform((v) => v || null)
    .refine((v) => !v || /^(https?:\/\/|\/|#)/.test(v), 'Links must start with https://, / or #.'),
  is_active: z.boolean().default(true),
})

adminRouter.get('/announcements', wrap(async (req, res) => {
  res.json(await query('SELECT * FROM announcements ORDER BY sort_order, id'))
}))

adminRouter.post('/announcements', wrap(async (req, res) => {
  const { data, error } = validate(announcementSchema, req.body)
  if (error) return bad(res, error)
  const [{ next }] = await query('SELECT COALESCE(MAX(sort_order), 0) + 1 AS next FROM announcements')
  const result = await query('INSERT INTO announcements (text, url, is_active, sort_order) VALUES (?, ?, ?, ?)', [data.text, data.url, data.is_active ? 1 : 0, next])
  await logActivity(req, 'announcement_create', 'announcement', result.insertId, data.text)
  res.status(201).json({ id: result.insertId })
}))

adminRouter.put('/announcements/:id', wrap(async (req, res) => {
  const { data, error } = validate(announcementSchema, req.body)
  if (error) return bad(res, error)
  await query('UPDATE announcements SET text = ?, url = ?, is_active = ? WHERE id = ?', [data.text, data.url, data.is_active ? 1 : 0, req.params.id])
  await logActivity(req, 'announcement_update', 'announcement', Number(req.params.id), data.text)
  res.json({ ok: true })
}))

adminRouter.post('/announcements/reorder', wrap(async (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(Number).filter(Boolean) : []
  for (const [i, id] of ids.entries()) await query('UPDATE announcements SET sort_order = ? WHERE id = ?', [i, id])
  await logActivity(req, 'announcement_reorder', 'announcement', null, ids.join(','))
  res.json({ ok: true })
}))

adminRouter.delete('/announcements/:id', wrap(async (req, res) => {
  const a = await one('SELECT text FROM announcements WHERE id = ?', [req.params.id])
  await query('DELETE FROM announcements WHERE id = ?', [req.params.id])
  await logActivity(req, 'announcement_delete', 'announcement', Number(req.params.id), a?.text)
  res.json({ ok: true })
}))

// ---------------------------------------------------------------------------
// Website settings
// ---------------------------------------------------------------------------
const urlOrEmpty = z.string().trim().max(300).optional().default('')
  .refine((v) => !v || /^https:\/\//.test(v), 'Social links must start with https://')
const phoneish = (label) => z.string().trim().max(30).refine((v) => !v || /^[+\d][\d\s-]{6,}$/.test(v), `${label} looks invalid.`)

const siteSchema = z.object({
  topBadge: z.string().trim().max(40),
  topTagline: z.string().trim().max(120),
  phone: phoneish('Phone number'),
  tollFree: phoneish('Toll-free number'),
  email: z.string().trim().email('Enter a valid email address.').max(190),
  whatsapp: phoneish('WhatsApp number'),
  address: z.string().trim().max(300),
  social: z.object({ youtube: urlOrEmpty, linkedin: urlOrEmpty, instagram: urlOrEmpty, facebook: urlOrEmpty, x: urlOrEmpty }),
})

adminRouter.get('/settings/site', wrap(async (req, res) => {
  res.json(await getSiteSettings())
}))

adminRouter.put('/settings/site', requireRole('admin'), wrap(async (req, res) => {
  const { data, error } = validate(siteSchema, req.body)
  if (error) return bad(res, error)
  const current = await getSiteSettings()
  await saveSiteSettings({ ...current, ...data })
  await logActivity(req, 'settings_update', 'settings', null, 'Website contact details')
  res.json({ ok: true })
}))

// Company figures used across the website: administrators only
const count = z.coerce.number().int('Use whole numbers.').min(0).max(100000000)
adminRouter.put('/settings/stats', requireRole('admin'), wrap(async (req, res) => {
  const { data, error } = validate(
    z.object({
      foundedYear: z.coerce.number().int().min(1900, 'Check the founding year.').max(new Date().getFullYear(), 'Check the founding year.'),
      years: count,
      cities: count,
      states: count,
      branches: count,
      partnerBanks: count,
      insurancePartners: count,
      rating: z.string().trim().max(10).regex(/^\d(\.\d)?$/, 'Rating should look like 4.9'),
      borrowers: z.string().trim().max(20),
      dsaPartners: z.string().trim().max(20),
    }),
    req.body,
  )
  if (error) return bad(res, error)
  const current = await getSiteSettings()
  await saveSiteSettings({ ...current, stats: data })
  await logActivity(req, 'stats_update', 'settings', null, 'Company figures')
  res.json({ ok: true })
}))

// Zonal offices in the "Our presence" section: administrators only, like the corporate address
adminRouter.put('/settings/zonal-offices', requireRole('admin'), wrap(async (req, res) => {
  const { data, error } = validate(
    z.object({
      offices: z.array(z.object({
        city: z.string().trim().min(2, 'Enter the city of each zonal office.').max(60),
        address: z.string().trim().min(5, 'Enter the address of each zonal office.').max(300),
      })).max(10, 'You can add up to 10 zonal offices.'),
    }),
    req.body,
  )
  if (error) return bad(res, error)
  const current = await getSiteSettings()
  await saveSiteSettings({ ...current, zonalOffices: data.offices })
  await logActivity(req, 'zonal_offices_update', 'settings', null, data.offices.map((o) => o.city).join(', ') || 'None')
  res.json({ ok: true })
}))

// Managing Director message: editors can change it with the leadership team
adminRouter.put('/settings/md-message', wrap(async (req, res) => {
  const { data, error } = validate(
    z.object({
      quote: z.string().trim().min(20, 'Write the message.').max(2000),
      credentials: z.array(z.string().trim().max(120)).max(5).transform((a) => a.filter(Boolean)),
    }),
    req.body,
  )
  if (error) return bad(res, error)
  const current = await getSiteSettings()
  await saveSiteSettings({ ...current, mdMessage: data })
  await logActivity(req, 'md_message_update', 'settings', null, 'Managing Director message')
  res.json({ ok: true })
}))

// Which home page Social & Resources tabs are shown: editors can change these
adminRouter.put('/settings/resource-tabs', wrap(async (req, res) => {
  const { data, error } = validate(
    z.object({ video: z.boolean(), posts: z.boolean(), articles: z.boolean(), calculators: z.boolean(), gallery: z.boolean() }),
    req.body,
  )
  if (error) return bad(res, error)
  const current = await getSiteSettings()
  await saveSiteSettings({ ...current, resourceTabs: data })
  const hidden = Object.entries(data).filter(([, v]) => !v).map(([k]) => k)
  await logActivity(req, 'resource_tabs_update', 'settings', null, hidden.length ? `Hidden: ${hidden.join(', ')}` : 'All tabs shown')
  res.json({ ok: true })
}))

// Language menu on the website on/off: administrators only, with the other website settings
adminRouter.put('/settings/language', requireRole('admin'), wrap(async (req, res) => {
  const { data, error } = validate(z.object({ enabled: z.boolean() }), req.body)
  if (error) return bad(res, error)
  const current = await getSiteSettings()
  await saveSiteSettings({ ...current, showLanguage: data.enabled })
  await logActivity(req, 'language_toggle', 'settings', null, data.enabled ? 'Language menu shown' : 'Language menu hidden')
  res.json({ ok: true })
}))

// Whole branch directory on the DSA page on/off: editors can change it with the branches
adminRouter.put('/settings/show-branches', wrap(async (req, res) => {
  const { data, error } = validate(z.object({ enabled: z.boolean() }), req.body)
  if (error) return bad(res, error)
  const current = await getSiteSettings()
  await saveSiteSettings({ ...current, showBranches: data.enabled })
  await logActivity(req, 'branches_toggle', 'settings', null, data.enabled ? 'Branch section shown' : 'Branch section hidden')
  res.json({ ok: true })
}))

// Live Update strip on/off and button text: editors can change these with the messages
adminRouter.put('/settings/live-update', wrap(async (req, res) => {
  const { data, error } = validate(
    z.object({ enabled: z.boolean(), ctaText: z.string().trim().max(30).optional().default('') }),
    req.body,
  )
  if (error) return bad(res, error)
  const current = await getSiteSettings()
  await saveSiteSettings({ ...current, liveUpdate: { ...current.liveUpdate, ...data } })
  await logActivity(req, 'live_update_toggle', 'settings', null, data.enabled ? 'Live Update shown' : 'Live Update hidden')
  res.json({ ok: true })
}))

// ---------------------------------------------------------------------------
// Photo gallery
// ---------------------------------------------------------------------------
const uploadPath = z.string().trim().max(300).refine((v) => /^\/uploads\/[\w.-]+$/.test(v), 'Invalid image.')
const photoSchema = z.object({
  image: uploadPath,
  thumb: uploadPath.optional().nullable(),
  width: z.number().int().positive().max(20000).optional().nullable(),
  height: z.number().int().positive().max(20000).optional().nullable(),
  caption: z.string().trim().max(200).optional().nullable().transform((v) => v || null),
  album: z.string().trim().max(60).optional().nullable().transform((v) => v || null),
  is_active: z.boolean().default(true),
})
const photoEditSchema = photoSchema.pick({ caption: true, album: true, is_active: true })

adminRouter.get('/gallery', wrap(async (req, res) => {
  res.json(await query('SELECT * FROM gallery_photos ORDER BY sort_order, id DESC'))
}))

adminRouter.post('/gallery', wrap(async (req, res) => {
  const { data, error } = validate(photoSchema, req.body)
  if (error) return bad(res, error)
  // New photos go first
  await query('UPDATE gallery_photos SET sort_order = sort_order + 1')
  const result = await query(
    'INSERT INTO gallery_photos (image, thumb, width, height, caption, album, is_active, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, 0)',
    [data.image, data.thumb || null, data.width || null, data.height || null, data.caption, data.album, data.is_active ? 1 : 0],
  )
  await logActivity(req, 'gallery_add', 'photo', result.insertId, data.caption || data.image)
  res.status(201).json({ id: result.insertId })
}))

adminRouter.put('/gallery/:id', wrap(async (req, res) => {
  const { data, error } = validate(photoEditSchema, req.body)
  if (error) return bad(res, error)
  await query('UPDATE gallery_photos SET caption = ?, album = ?, is_active = ? WHERE id = ?', [data.caption, data.album, data.is_active ? 1 : 0, req.params.id])
  await logActivity(req, 'gallery_update', 'photo', Number(req.params.id), data.caption)
  res.json({ ok: true })
}))

adminRouter.post('/gallery/reorder', wrap(async (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(Number).filter(Boolean) : []
  for (const [i, id] of ids.entries()) await query('UPDATE gallery_photos SET sort_order = ? WHERE id = ?', [i, id])
  await logActivity(req, 'gallery_reorder', 'photo', null, `${ids.length} photos`)
  res.json({ ok: true })
}))

adminRouter.delete('/gallery/:id', wrap(async (req, res) => {
  const photo = await one('SELECT image, thumb, caption FROM gallery_photos WHERE id = ?', [req.params.id])
  if (!photo) return bad(res, 'Photo not found.', 404)
  await query('DELETE FROM gallery_photos WHERE id = ?', [req.params.id])
  // Remove the files too (only if no blog post or other photo still uses them)
  for (const file of [photo.image, photo.thumb].filter(Boolean)) {
    const stillUsed = await one('SELECT id FROM gallery_photos WHERE image = ? OR thumb = ? LIMIT 1', [file, file])
    const inPosts = await one('SELECT id FROM posts WHERE cover_image = ? OR content_md LIKE ? LIMIT 1', [file, `%${file}%`])
    if (!stillUsed && !inPosts) fs.promises.unlink(path.join(config.uploadDir, path.basename(file))).catch(() => {})
  }
  await logActivity(req, 'gallery_delete', 'photo', Number(req.params.id), photo.caption || photo.image)
  res.json({ ok: true })
}))

// ---------------------------------------------------------------------------
// Leadership team & group companies
// ---------------------------------------------------------------------------
const memberSchema = z.object({
  name: z.string().trim().min(2, 'Enter the name.').max(120),
  designation: z.string().trim().max(120).optional().nullable().transform((v) => v || null),
  bio: z.string().trim().max(500).optional().nullable().transform((v) => v || null),
  category: z.enum(['founder', 'core', 'leader'], { message: 'Choose a section.' }).optional(),
  photo: z.string().trim().max(300).optional().nullable().transform((v) => v || null)
    .refine((v) => !v || /^\/uploads\/[\w.-]+$/.test(v), 'Invalid photo.'),
  spotlight: z.boolean().default(false),
  is_active: z.boolean().default(true),
})

async function removeUploadIfUnused(file) {
  if (!file || !file.startsWith('/uploads/')) return
  const inTeam = (await one('SELECT id FROM team_members WHERE photo = ? LIMIT 1', [file]))
    || (await one('SELECT id FROM testimonials WHERE photo = ? LIMIT 1', [file]))
  const inGallery = await one('SELECT id FROM gallery_photos WHERE image = ? OR thumb = ? LIMIT 1', [file, file])
  const inPosts = await one('SELECT id FROM posts WHERE cover_image = ? OR content_md LIKE ? LIMIT 1', [file, `%${file}%`])
  if (!inTeam && !inGallery && !inPosts) fs.promises.unlink(path.join(config.uploadDir, path.basename(file))).catch(() => {})
}

adminRouter.get('/team', wrap(async (req, res) => {
  res.json(await query('SELECT * FROM team_members ORDER BY sort_order, id'))
}))

adminRouter.post('/team', wrap(async (req, res) => {
  const { data, error } = validate(memberSchema, req.body)
  if (error) return bad(res, error)
  if (data.spotlight) await query('UPDATE team_members SET spotlight = 0')
  const [{ next }] = await query('SELECT COALESCE(MAX(sort_order), 0) + 1 AS next FROM team_members')
  const result = await query(
    'INSERT INTO team_members (name, designation, bio, category, photo, spotlight, is_active, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [data.name, data.designation, data.bio, data.category || 'leader', data.photo, data.spotlight ? 1 : 0, data.is_active ? 1 : 0, next],
  )
  await logActivity(req, 'team_add', 'member', result.insertId, data.name)
  res.status(201).json({ id: result.insertId })
}))

adminRouter.put('/team/:id', wrap(async (req, res) => {
  const { data, error } = validate(memberSchema, req.body)
  if (error) return bad(res, error)
  const existing = await one('SELECT photo FROM team_members WHERE id = ?', [req.params.id])
  if (!existing) return bad(res, 'Team member not found.', 404)
  if (data.spotlight) await query('UPDATE team_members SET spotlight = 0 WHERE id <> ?', [req.params.id])
  await query(
    'UPDATE team_members SET name = ?, designation = ?, bio = ?, category = COALESCE(?, category), photo = ?, spotlight = ?, is_active = ? WHERE id = ?',
    [data.name, data.designation, data.bio, data.category || null, data.photo, data.spotlight ? 1 : 0, data.is_active ? 1 : 0, req.params.id],
  )
  if (existing.photo && existing.photo !== data.photo) await removeUploadIfUnused(existing.photo)
  await logActivity(req, 'team_update', 'member', Number(req.params.id), data.name)
  res.json({ ok: true })
}))

adminRouter.post('/team/reorder', wrap(async (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(Number).filter(Boolean) : []
  for (const [i, id] of ids.entries()) await query('UPDATE team_members SET sort_order = ? WHERE id = ?', [i, id])
  await logActivity(req, 'team_reorder', 'member', null, `${ids.length} members`)
  res.json({ ok: true })
}))

adminRouter.delete('/team/:id', wrap(async (req, res) => {
  const m = await one('SELECT name, photo FROM team_members WHERE id = ?', [req.params.id])
  if (!m) return bad(res, 'Team member not found.', 404)
  await query('DELETE FROM team_members WHERE id = ?', [req.params.id])
  await removeUploadIfUnused(m.photo)
  await logActivity(req, 'team_delete', 'member', Number(req.params.id), m.name)
  res.json({ ok: true })
}))

adminRouter.put('/settings/group-companies', wrap(async (req, res) => {
  const { data, error } = validate(
    z.object({
      companies: z.array(z.object({
        name: z.string().trim().min(2, 'Enter each company name.').max(120),
        url: z.string().trim().max(300).optional().default('').refine((v) => !v || /^https?:\/\//.test(v), 'Company links must start with https://'),
      })).max(20),
    }),
    req.body,
  )
  if (error) return bad(res, error)
  const current = await getSiteSettings()
  await saveSiteSettings({ ...current, groupCompanies: data.companies })
  await logActivity(req, 'group_companies_update', 'settings', null, data.companies.map((c) => c.name).join(', '))
  res.json({ ok: true })
}))

// ---------------------------------------------------------------------------
// Testimonials
// ---------------------------------------------------------------------------
const optText = (max) => z.string().trim().max(max).optional().nullable().transform((v) => v || null)
const testimonialSchema = z.object({
  name: z.string().trim().min(2, 'Enter the customer’s name.').max(120),
  role: optText(120),
  city: optText(80),
  product: optText(80),
  quote: z.string().trim().min(10, 'Write the testimonial (at least 10 characters).').max(700),
  stars: z.coerce.number().int().min(1).max(5).default(5),
  photo: optText(300).refine((v) => !v || /^\/uploads\/[\w.-]+$/.test(v), 'Invalid photo.'),
  is_active: z.boolean().default(true),
})
const testimonialValues = (d) => [d.name, d.role, d.city, d.product, d.quote.replace(/^[“"]|[”"]$/g, ''), d.stars, d.photo, d.is_active ? 1 : 0]

adminRouter.get('/testimonials', wrap(async (req, res) => {
  res.json(await query('SELECT * FROM testimonials ORDER BY sort_order, id'))
}))

adminRouter.post('/testimonials', wrap(async (req, res) => {
  const { data, error } = validate(testimonialSchema, req.body)
  if (error) return bad(res, error)
  const [{ next }] = await query('SELECT COALESCE(MAX(sort_order), 0) + 1 AS next FROM testimonials')
  const result = await query(
    'INSERT INTO testimonials (name, role, city, product, quote, stars, photo, is_active, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [...testimonialValues(data), next],
  )
  await logActivity(req, 'testimonial_add', 'testimonial', result.insertId, data.name)
  res.status(201).json({ id: result.insertId })
}))

adminRouter.put('/testimonials/:id', wrap(async (req, res) => {
  const { data, error } = validate(testimonialSchema, req.body)
  if (error) return bad(res, error)
  const existing = await one('SELECT photo FROM testimonials WHERE id = ?', [req.params.id])
  if (!existing) return bad(res, 'Testimonial not found.', 404)
  await query(
    'UPDATE testimonials SET name = ?, role = ?, city = ?, product = ?, quote = ?, stars = ?, photo = ?, is_active = ? WHERE id = ?',
    [...testimonialValues(data), req.params.id],
  )
  if (existing.photo && existing.photo !== data.photo) await removeUploadIfUnused(existing.photo)
  await logActivity(req, 'testimonial_update', 'testimonial', Number(req.params.id), data.name)
  res.json({ ok: true })
}))

adminRouter.post('/testimonials/reorder', wrap(async (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(Number).filter(Boolean) : []
  for (const [i, id] of ids.entries()) await query('UPDATE testimonials SET sort_order = ? WHERE id = ?', [i, id])
  await logActivity(req, 'testimonial_reorder', 'testimonial', null, `${ids.length} testimonials`)
  res.json({ ok: true })
}))

adminRouter.delete('/testimonials/:id', wrap(async (req, res) => {
  const t = await one('SELECT name, photo FROM testimonials WHERE id = ?', [req.params.id])
  if (!t) return bad(res, 'Testimonial not found.', 404)
  await query('DELETE FROM testimonials WHERE id = ?', [req.params.id])
  await removeUploadIfUnused(t.photo)
  await logActivity(req, 'testimonial_delete', 'testimonial', Number(req.params.id), t.name)
  res.json({ ok: true })
}))

// ---------------------------------------------------------------------------
// Branch network
// ---------------------------------------------------------------------------
const emailList = z.string().trim().max(300).optional().nullable()
  .transform((v) => (v || '').split(/[\s,;/]+/).filter(Boolean).map((e) => e.toLowerCase()))
  .refine((list) => list.every((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)), 'Check the email address (separate several with commas).')
  .transform((list) => list.join(', ') || null)
const branchSchema = z.object({
  region: z.string().trim().min(2, 'Enter the state / region.').max(80),
  city: z.string().trim().min(2, 'Enter the city.').max(80),
  pincode: z.string().trim().max(10).optional().nullable().transform((v) => v || null)
    .refine((v) => !v || /^\d{6}$/.test(v), 'Pincode must be 6 digits.'),
  kind: z.enum(['head_office', 'branch', 'channel']).default('branch'),
  person: optText(160),
  reports_to: optText(160),
  email: emailList,
  address: z.string().trim().min(5, 'Enter the branch address.').max(500),
  is_active: z.boolean().default(true),
})
const branchValues = (d) => [d.region, d.city, d.pincode, d.kind, d.person, d.reports_to, d.email, d.address, d.is_active ? 1 : 0]

adminRouter.get('/branches', wrap(async (req, res) => {
  res.json(await query('SELECT * FROM branches ORDER BY sort_order, id'))
}))

adminRouter.post('/branches', wrap(async (req, res) => {
  const { data, error } = validate(branchSchema, req.body)
  if (error) return bad(res, error)
  // Place a new branch after the last one in the same state so the list stays grouped
  const [{ after }] = await query('SELECT COALESCE(MAX(sort_order), (SELECT COALESCE(MAX(sort_order), 0) FROM branches)) AS after FROM branches WHERE region = ?', [data.region])
  await query('UPDATE branches SET sort_order = sort_order + 1 WHERE sort_order > ?', [after])
  const result = await query(
    'INSERT INTO branches (region, city, pincode, kind, person, reports_to, email, address, is_active, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [...branchValues(data), after + 1],
  )
  await logActivity(req, 'branch_add', 'branch', result.insertId, `${data.city}: ${data.person || data.address}`)
  res.status(201).json({ id: result.insertId })
}))

adminRouter.put('/branches/:id', wrap(async (req, res) => {
  const { data, error } = validate(branchSchema, req.body)
  if (error) return bad(res, error)
  const existing = await one('SELECT id FROM branches WHERE id = ?', [req.params.id])
  if (!existing) return bad(res, 'Branch not found.', 404)
  await query(
    'UPDATE branches SET region = ?, city = ?, pincode = ?, kind = ?, person = ?, reports_to = ?, email = ?, address = ?, is_active = ? WHERE id = ?',
    [...branchValues(data), req.params.id],
  )
  await logActivity(req, 'branch_update', 'branch', Number(req.params.id), `${data.city}: ${data.person || data.address}`)
  res.json({ ok: true })
}))

adminRouter.delete('/branches/:id', wrap(async (req, res) => {
  const b = await one('SELECT city, person FROM branches WHERE id = ?', [req.params.id])
  if (!b) return bad(res, 'Branch not found.', 404)
  await query('DELETE FROM branches WHERE id = ?', [req.params.id])
  await logActivity(req, 'branch_delete', 'branch', Number(req.params.id), `${b.city}: ${b.person || ''}`)
  res.json({ ok: true })
}))

// Bulk import from a spreadsheet (CSV parsed in the browser). Admins only, because "replace" wipes the list.
adminRouter.post('/branches/import', requireRole('admin'), wrap(async (req, res) => {
  const mode = req.body?.mode === 'replace' ? 'replace' : 'append'
  const rows = Array.isArray(req.body?.rows) ? req.body.rows : []
  if (!rows.length) return bad(res, 'The file has no branch rows.')
  if (rows.length > 2000) return bad(res, 'Import at most 2,000 branches at a time.')
  const clean = []
  for (const [i, row] of rows.entries()) {
    const { data, error } = validate(branchSchema, row)
    if (error) return bad(res, `Row ${i + 2}: ${error}`)
    clean.push(data)
  }
  if (mode === 'replace') await query('DELETE FROM branches')
  const [{ start }] = await query('SELECT COALESCE(MAX(sort_order), 0) + 1 AS start FROM branches')
  for (const [i, d] of clean.entries()) {
    await query(
      'INSERT INTO branches (region, city, pincode, kind, person, reports_to, email, address, is_active, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [...branchValues(d), start + i],
    )
  }
  await logActivity(req, 'branch_import', 'branch', null, `${mode === 'replace' ? 'Replaced list with' : 'Added'} ${clean.length} branches`)
  res.json({ ok: true, imported: clean.length })
}))

// ---------------------------------------------------------------------------
// Loan & insurance products
// ---------------------------------------------------------------------------
const txt = (max) => z.string().trim().max(max).optional().default('')
const txtList = (items, max) => z.array(z.string().trim().max(max)).max(items).optional().default([]).transform((a) => a.filter(Boolean))
const productSchema = z.object({
  kind: z.enum(['loan', 'insurance']),
  slug: z.string().trim().toLowerCase().max(80)
    .regex(/^\/[a-z0-9]+(-[a-z0-9]+)*$/, 'The page address must look like /home-loan (lowercase letters, numbers and hyphens).')
    .refine((v) => !RESERVED_SLUGS.includes(v) && !legacyRedirects[v], 'That page address is already used by another page.'),
  name: z.string().trim().min(2, 'Enter the product name.').max(80),
  shortName: txt(60),
  group: z.string().trim().max(40),
  icon: z.enum(PRODUCT_ICONS).default('briefcase'),
  tag: txt(30),
  cardDesc: z.string().trim().min(10, 'Write a short card description (at least 10 characters).').max(200),
  features: txtList(4, 40),
  shortDesc: txt(80),
  heroTag: txt(80),
  heroTitle: z.string().trim().min(2, 'Enter the banner title.').max(90),
  heroTitleEm: txt(60),
  heroDesc: txt(1000),
  badges: txtList(6, 40),
  highlights: z.array(z.object({ label: txt(30), value: txt(30), suffix: txt(40) })).max(4).optional().default([])
    .transform((a) => a.filter((h) => h.label || h.value)),
  guide: z.array(z.object({ heading: txt(120), body: txt(2000) })).max(8).optional().default([])
    .transform((a) => a.filter((g) => g.heading && g.body)),
  eligibilitySalaried: txtList(10, 300),
  eligibilitySelfEmployed: txtList(10, 300),
  documents: txtList(12, 300),
  faqs: z.array(z.object({ q: txt(200), a: txt(1200) })).max(15).optional().default([])
    .transform((a) => a.filter((f) => f.q && f.a)),
  partners: z.array(z.object({ name: z.string().trim().min(1).max(80), logo: z.string().trim().max(200).nullable().optional(), type: txt(60) })).max(60).optional().default([]),
  emiPreset: z.object({
    min: z.coerce.number().positive(),
    max: z.coerce.number().positive(),
    defaultAmount: z.coerce.number().positive(),
    defaultYears: z.coerce.number().positive().max(40),
    defaultRate: z.coerce.number().positive().max(40),
  }).nullable().optional()
    .refine((e) => !e || (e.min < e.max && e.defaultAmount >= e.min && e.defaultAmount <= e.max), 'EMI calculator: the default amount must sit between the minimum and maximum.'),
  seo: z.object({
    title: z.string().trim().min(10, 'Enter a Google title (at least 10 characters).').max(90),
    description: z.string().trim().min(30, 'Enter a Google description (at least 30 characters).').max(200),
  }),
  is_active: z.boolean().default(true),
}).refine((p) => PRODUCT_GROUPS[p.kind].includes(p.group), { message: 'Choose a section for this product.' })

const productData = (d) => {
  const { slug: _slug, kind: _kind, is_active: _active, ...data } = d
  if (d.kind !== 'loan') delete data.emiPreset
  return JSON.stringify(data)
}
const adminProduct = (r) => ({ id: r.id, is_active: Boolean(r.is_active), sort_order: r.sort_order, updated_at: r.updated_at, ...productFromRow(r) })

adminRouter.get('/products', wrap(async (req, res) => {
  const rows = await query("SELECT * FROM products ORDER BY FIELD(kind, 'loan', 'insurance'), sort_order, id")
  res.json(rows.map(adminProduct))
}))

adminRouter.get('/products/:id', wrap(async (req, res) => {
  const row = await one('SELECT * FROM products WHERE id = ?', [req.params.id])
  if (!row) return bad(res, 'Product not found.', 404)
  res.json(adminProduct(row))
}))

adminRouter.post('/products', wrap(async (req, res) => {
  const { data, error } = validate(productSchema, req.body)
  if (error) return bad(res, error)
  if (await one('SELECT id FROM products WHERE slug = ?', [data.slug])) return bad(res, `Another product already uses ${data.slug}.`)
  const [{ next }] = await query('SELECT COALESCE(MAX(sort_order), -1) + 1 AS next FROM products WHERE kind = ?', [data.kind])
  const result = await query('INSERT INTO products (slug, kind, data, sort_order, is_active) VALUES (?, ?, ?, ?, ?)',
    [data.slug, data.kind, productData(data), next, data.is_active ? 1 : 0])
  invalidateProducts()
  await logActivity(req, 'product_add', 'product', result.insertId, data.name)
  res.status(201).json({ id: result.insertId })
}))

adminRouter.put('/products/:id', wrap(async (req, res) => {
  const { data, error } = validate(productSchema, req.body)
  if (error) return bad(res, error)
  const existing = await one('SELECT id, kind FROM products WHERE id = ?', [req.params.id])
  if (!existing) return bad(res, 'Product not found.', 404)
  if (await one('SELECT id FROM products WHERE slug = ? AND id <> ?', [data.slug, req.params.id])) return bad(res, `Another product already uses ${data.slug}.`)
  await query('UPDATE products SET slug = ?, kind = ?, data = ?, is_active = ? WHERE id = ?',
    [data.slug, data.kind, productData(data), data.is_active ? 1 : 0, req.params.id])
  invalidateProducts()
  await logActivity(req, 'product_update', 'product', Number(req.params.id), data.name)
  res.json({ ok: true })
}))

// Show / hide without re-sending the whole product
adminRouter.patch('/products/:id', wrap(async (req, res) => {
  const row = await one('SELECT id, data FROM products WHERE id = ?', [req.params.id])
  if (!row) return bad(res, 'Product not found.', 404)
  const active = Boolean(req.body?.is_active)
  await query('UPDATE products SET is_active = ? WHERE id = ?', [active ? 1 : 0, req.params.id])
  invalidateProducts()
  await logActivity(req, active ? 'product_show' : 'product_hide', 'product', Number(req.params.id), JSON.parse(row.data).name)
  res.json({ ok: true })
}))

adminRouter.post('/products/reorder', wrap(async (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(Number).filter(Boolean) : []
  for (const [i, id] of ids.entries()) await query('UPDATE products SET sort_order = ? WHERE id = ?', [i, id])
  invalidateProducts()
  await logActivity(req, 'product_reorder', 'product', null, `${ids.length} products`)
  res.json({ ok: true })
}))

adminRouter.delete('/products/:id', requireRole('admin'), wrap(async (req, res) => {
  const row = await one('SELECT id, data FROM products WHERE id = ?', [req.params.id])
  if (!row) return bad(res, 'Product not found.', 404)
  await query('DELETE FROM products WHERE id = ?', [req.params.id])
  invalidateProducts()
  await logActivity(req, 'product_delete', 'product', Number(req.params.id), JSON.parse(row.data).name)
  res.json({ ok: true })
}))

// ---------------------------------------------------------------------------
// Users (admins only)
// ---------------------------------------------------------------------------
adminRouter.get('/users', wrap(async (req, res) => {
  // Everyone can see the list (for assigning leads); only admins can change it
  res.json(await query('SELECT id, name, email, role, is_active, last_login_at, created_at FROM users ORDER BY name'))
}))

adminRouter.post('/users', requireRole('admin'), wrap(async (req, res) => {
  const { data, error } = validate(
    z.object({ name: z.string().trim().min(2).max(120), email: z.string().trim().toLowerCase().email(), role: z.enum(['admin', 'editor']) }),
    req.body,
  )
  if (error) return bad(res, error)
  if (await one('SELECT id FROM users WHERE email = ?', [data.email])) return bad(res, 'A user with this email already exists.')
  const password = crypto.randomBytes(9).toString('base64url')
  const result = await query('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)', [data.name, data.email, await bcrypt.hash(password, 12), data.role])
  await logActivity(req, 'user_create', 'user', result.insertId, data.email)
  res.status(201).json({ id: result.insertId, temporaryPassword: password })
}))

adminRouter.patch('/users/:id', requireRole('admin'), wrap(async (req, res) => {
  const { data, error } = validate(z.object({ role: z.enum(['admin', 'editor']).optional(), is_active: z.boolean().optional() }), req.body)
  if (error) return bad(res, error)
  if (Number(req.params.id) === req.user.id) return bad(res, 'You cannot change your own role or status.')
  if (data.role) await query('UPDATE users SET role = ? WHERE id = ?', [data.role, req.params.id])
  if (data.is_active !== undefined) await query('UPDATE users SET is_active = ? WHERE id = ?', [data.is_active ? 1 : 0, req.params.id])
  await logActivity(req, 'user_update', 'user', Number(req.params.id), JSON.stringify(data))
  res.json({ ok: true })
}))

adminRouter.post('/users/:id/reset-password', requireRole('admin'), wrap(async (req, res) => {
  const password = crypto.randomBytes(9).toString('base64url')
  await query('UPDATE users SET password_hash = ? WHERE id = ?', [await bcrypt.hash(password, 12), req.params.id])
  await logActivity(req, 'user_password_reset', 'user', Number(req.params.id))
  res.json({ temporaryPassword: password })
}))

// ---------------------------------------------------------------------------
// Activity log & system
// ---------------------------------------------------------------------------
adminRouter.get('/activity', wrap(async (req, res) => {
  const limit = 50
  const page = Math.max(1, Number(req.query.page) || 1)
  const rows = await query(
    `SELECT a.id, a.action, a.entity, a.entity_id, a.details, a.ip, a.created_at, u.name AS user_name
     FROM activity_log a LEFT JOIN users u ON u.id = a.user_id ORDER BY a.id DESC LIMIT ? OFFSET ?`,
    [limit, (page - 1) * limit],
  )
  const [{ total }] = await query('SELECT COUNT(*) AS total FROM activity_log')
  res.json({ rows, page, pages: Math.ceil(total / limit) })
}))

adminRouter.get('/system', requireRole('admin'), wrap(async (req, res) => {
  let mail
  try {
    mail = await verifyMailer()
  } catch (err) {
    mail = { ok: false, reason: err.message }
  }
  res.json({ mail, notifyTo: config.mail.notifyTo, uploadDir: path.basename(config.uploadDir), yourIp: req.ip, ipSource: req.ipSource, trustProxy: config.trustProxy,
    // Proxy chain as received (admins only), to choose TRUST_PROXY correctly
    proxyChain: { forwardedFor: req.get('x-forwarded-for') || null, cfConnectingIp: req.get('cf-connecting-ip') || null, netlifyClientIp: req.get('x-nf-client-connection-ip') || null, socket: req.socket.remoteAddress } })
}))

adminRouter.post('/system/test-email', requireRole('admin'), wrap(async (req, res) => {
  try {
    const status = await sendLeadNotification({
      id: 0, name: 'Test enquiry', phone: '9000000000', product: 'Test', city: 'Indore', source: 'admin-test', message: 'This is a test email from the admin portal.',
    })
    if (status === 'skipped') return bad(res, 'Email is not configured. Set SMTP_USER and SMTP_PASS on the server.')
    res.json({ ok: true, to: config.mail.notifyTo })
  } catch (err) {
    bad(res, `Email failed: ${err.message}`, 502)
  }
}))
