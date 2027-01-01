import express from 'express'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'
import { one, query } from '../db.js'
import { sendLeadNotification } from '../mailer.js'
import { clientIp } from '../util.js'
import { getSiteSettings } from '../settings.js'
import { getActiveProducts } from '../products.js'
import { RESOURCE_STYLES, THUMBNAIL_STYLE, cardVideoId } from '../../src/data/resourceStyles.js'

export const publicRouter = express.Router()

const optional = (max) => z.string().trim().max(max).optional().transform((v) => v || null)

const leadSchema = z.object({
  name: z.string().trim().max(120).optional().default('').refine((v) => v === '' || v.length >= 2, 'Please enter your name.'),
  phone: z
    .string()
    .transform((v) => v.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, ''))
    .refine((v) => /^[6-9]\d{9}$/.test(v), 'Please enter a valid 10-digit Indian mobile number.'),
  email: z.string().trim().email('Please enter a valid email.').max(190).optional().or(z.literal('')).transform((v) => v || null),
  product: optional(120),
  city: optional(120),
  amount: optional(60),
  message: optional(2000),
  source: z.string().trim().max(60).default('website'),
  page: optional(255),
  referrer: optional(500),
  utm_source: optional(120),
  utm_medium: optional(120),
  utm_campaign: optional(120),
  website: z.string().max(0, 'spam').optional(), // honeypot: real visitors never fill this hidden field
})

const leadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many requests. Please call us on +91 83590 77000.' },
})

// ---------------------------------------------------------------------------
// Visitor counter (admin dashboard): one row per browser per day, no personal data, bots left out
// ---------------------------------------------------------------------------
const visitLimiter = rateLimit({ windowMs: 60 * 1000, limit: 120, standardHeaders: 'draft-7', legacyHeaders: false, message: { ok: false } })
const BOT_UA = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|whatsapp|telegram|monitor|curl|wget|python|axios|node-fetch|go-http/i
const SEARCH_HOSTS = [['google.', 'Google'], ['bing.', 'Bing'], ['yahoo.', 'Yahoo'], ['duckduckgo.', 'DuckDuckGo'], ['facebook.', 'Facebook'], ['fb.', 'Facebook'], ['instagram.', 'Instagram'], ['linkedin.', 'LinkedIn'], ['lnkd.in', 'LinkedIn'], ['t.co', 'X (Twitter)'], ['twitter.', 'X (Twitter)'], ['x.com', 'X (Twitter)'], ['youtube.', 'YouTube'], ['whatsapp.', 'WhatsApp'], ['chatgpt.', 'ChatGPT']]

function visitSource(utm, referrer) {
  if (utm) return String(utm).slice(0, 120)
  if (!referrer) return 'Direct'
  let host
  try { host = new URL(referrer).hostname.replace(/^www\./, '').toLowerCase() } catch { return 'Direct' }
  if (host.endsWith('parkersconsultings.com')) return 'Direct'
  const known = SEARCH_HOSTS.find(([k]) => host.includes(k))
  return known ? known[1] : host.slice(0, 120)
}

publicRouter.post('/track', visitLimiter, async (req, res) => {
  res.status(204).end() // the visitor never waits on this
  try {
    const { vid, path: page, ref, utm, mobile } = req.body || {}
    if (typeof vid !== 'string' || !/^[A-Za-z0-9_-]{16,40}$/.test(vid)) return
    if (BOT_UA.test(req.get('user-agent') || '')) return
    const landing = typeof page === 'string' && page.startsWith('/') && !page.startsWith('/admin') ? page.slice(0, 255) : null
    if (!landing) return
    await query(
      `INSERT INTO site_visits (day, visitor_id, views, landing_page, source, device)
       VALUES (DATE(UTC_TIMESTAMP() + INTERVAL 330 MINUTE), ?, 1, ?, ?, ?)
       ON DUPLICATE KEY UPDATE views = views + 1`,
      [vid, landing, visitSource(typeof utm === 'string' ? utm : null, typeof ref === 'string' ? ref : null), mobile ? 'mobile' : 'desktop'],
    )
  } catch (err) {
    console.error('Visit count failed:', err.message)
  }
})

publicRouter.post('/leads', leadLimiter, async (req, res, next) => {
  try {
    const parsed = leadSchema.safeParse(req.body || {})
    if (!parsed.success) {
      const issue = parsed.error.issues[0]
      if (issue?.message === 'spam') return res.json({ ok: true }) // silently drop bots
      return res.status(422).json({ message: issue?.message || 'Please check the form and try again.' })
    }
    const lead = parsed.data
    delete lead.website

    // Ignore accidental double-submits: same phone + product within 10 minutes
    const dup = await one(
      'SELECT id FROM leads WHERE phone = ? AND (product <=> ?) AND created_at > (UTC_TIMESTAMP() - INTERVAL 10 MINUTE)',
      [lead.phone, lead.product],
    )
    if (dup) return res.json({ ok: true, id: dup.id })

    const result = await query(
      `INSERT INTO leads (name, phone, email, product, city, amount, message, source, page, referrer, utm_source, utm_medium, utm_campaign, ip, user_agent)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        lead.name, lead.phone, lead.email, lead.product, lead.city, lead.amount, lead.message, lead.source, lead.page,
        lead.referrer, lead.utm_source, lead.utm_medium, lead.utm_campaign, clientIp(req), (req.get('user-agent') || '').slice(0, 500),
      ],
    )
    const id = result.insertId
    res.status(201).json({ ok: true, id })

    // Email after responding so the visitor never waits on SMTP
    try {
      const status = await sendLeadNotification({ ...lead, id })
      await query('UPDATE leads SET email_status = ? WHERE id = ?', [status, id])
    } catch (err) {
      console.error(`Lead ${id} email failed:`, err.message)
      await query('UPDATE leads SET email_status = ?, email_error = ? WHERE id = ?', ['failed', err.message.slice(0, 500), id])
    }
  } catch (err) {
    next(err)
  }
})

// ---- Blog ----
publicRouter.get('/posts', async (req, res, next) => {
  try {
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12))
    const page = Math.max(1, Number(req.query.page) || 1)
    const params = []
    let where = "status = 'published' AND published_at <= UTC_TIMESTAMP()"
    if (req.query.category) {
      where += ' AND category = ?'
      params.push(String(req.query.category))
    }
    const [{ total }] = await query(`SELECT COUNT(*) AS total FROM posts WHERE ${where}`, params)
    const posts = await query(
      `SELECT id, title, slug, excerpt, cover_image, category, read_minutes, published_at
       FROM posts WHERE ${where} ORDER BY published_at DESC LIMIT ? OFFSET ?`,
      [...params, limit, (page - 1) * limit],
    )
    res.set('Cache-Control', 'no-cache')
    res.json({ posts, total, page, pages: Math.ceil(total / limit) })
  } catch (err) {
    next(err)
  }
})

publicRouter.get('/posts/:slug', async (req, res, next) => {
  try {
    const post = await one(
      `SELECT p.id, p.title, p.slug, p.excerpt, p.content_html, p.cover_image, p.category, p.tags, p.read_minutes,
              p.seo_title, p.seo_description, p.published_at, p.updated_at, u.name AS author
       FROM posts p LEFT JOIN users u ON u.id = p.author_id
       WHERE p.slug = ? AND p.status = 'published' AND p.published_at <= UTC_TIMESTAMP()`,
      [req.params.slug],
    )
    if (!post) return res.status(404).json({ message: 'Article not found.' })
    res.set('Cache-Control', 'no-cache')
    res.json(post)
  } catch (err) {
    next(err)
  }
})

// ---- Social & resources section ----
publicRouter.get('/resources', async (req, res, next) => {
  try {
    const rows = await query(
      'SELECT id, tab, tag, title, description, meta, views, button_text, video_id, start_at, url, style FROM resources WHERE is_active = 1 ORDER BY tab, sort_order, id',
    )
    const grouped = { video: [], posts: [], articles: [], calculators: [] }
    for (const r of rows) {
      grouped[r.tab]?.push({
        id: r.id,
        tag: r.tag,
        title: r.title,
        desc: r.description,
        meta: r.meta,
        views: r.views,
        btnText: r.button_text,
        videoId: r.video_id,
        startAt: r.start_at,
        url: r.url,
        bg: (RESOURCE_STYLES[r.style] || RESOURCE_STYLES.navy).bg,
        // YouTube thumbnail as the card background (when chosen and the card links to a video)
        thumb: r.style === THUMBNAIL_STYLE ? cardVideoId(r) : null,
      })
    }
    res.set('Cache-Control', 'no-cache')
    res.json(grouped)
  } catch (err) {
    next(err)
  }
})

// ---- "Live Update" ticker ----
publicRouter.get('/announcements', async (req, res, next) => {
  try {
    const rows = await query('SELECT id, text, url FROM announcements WHERE is_active = 1 ORDER BY sort_order, id')
    res.set('Cache-Control', 'no-cache')
    res.json(rows)
  } catch (err) {
    next(err)
  }
})

// ---- Website settings (top bar, contact details, social links, Live Update switch) ----
publicRouter.get('/settings', async (req, res, next) => {
  try {
    res.set('Cache-Control', 'no-cache')
    res.json(await getSiteSettings())
  } catch (err) {
    next(err)
  }
})

// ---- Leadership team ----
publicRouter.get('/team', async (req, res, next) => {
  try {
    const rows = await query('SELECT id, name, designation, bio, category, photo, spotlight FROM team_members WHERE is_active = 1 ORDER BY sort_order, id')
    res.set('Cache-Control', 'no-cache')
    res.json(rows.map((m) => ({ ...m, spotlight: Boolean(m.spotlight) })))
  } catch (err) {
    next(err)
  }
})

// ---- Loan & insurance products (cards, menus and product pages) ----
publicRouter.get('/products', async (req, res, next) => {
  try {
    res.set('Cache-Control', 'no-cache')
    res.json(await getActiveProducts())
  } catch (err) {
    next(err)
  }
})

// ---- Branch network (no phone numbers or internal reporting lines) ----
publicRouter.get('/branches', async (req, res, next) => {
  try {
    // Section switched off in the admin: send nothing, so the contacts are not public either
    const { showBranches } = await getSiteSettings()
    const rows = !showBranches ? [] : await query('SELECT id, region, city, pincode, kind, person, email, address FROM branches WHERE is_active = 1 ORDER BY sort_order, id')
    res.set('Cache-Control', 'no-cache')
    res.json(rows)
  } catch (err) {
    next(err)
  }
})

// ---- Testimonials ----
publicRouter.get('/testimonials', async (req, res, next) => {
  try {
    const rows = await query('SELECT id, name, role, city, product, quote, stars, photo FROM testimonials WHERE is_active = 1 ORDER BY sort_order, id')
    res.set('Cache-Control', 'no-cache')
    res.json(rows)
  } catch (err) {
    next(err)
  }
})

// ---- Photo gallery ----
publicRouter.get('/gallery', async (req, res, next) => {
  try {
    const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 200))
    const params = []
    let where = 'is_active = 1'
    if (req.query.album) {
      where += ' AND album = ?'
      params.push(String(req.query.album))
    }
    const photos = await query(
      `SELECT id, image, thumb, width, height, caption, album FROM gallery_photos WHERE ${where} ORDER BY sort_order, id DESC LIMIT ?`,
      [...params, limit],
    )
    const albums = await query("SELECT album, COUNT(*) AS n FROM gallery_photos WHERE is_active = 1 AND album IS NOT NULL AND album <> '' GROUP BY album ORDER BY album")
    const [{ total }] = await query('SELECT COUNT(*) AS total FROM gallery_photos WHERE is_active = 1')
    res.set('Cache-Control', 'no-cache')
    res.json({ photos, albums, total })
  } catch (err) {
    next(err)
  }
})
