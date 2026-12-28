// Creates the database (if allowed), applies schema.sql and seeds initial content.
// Usage: npm run db:migrate
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import mysql from 'mysql2/promise'
import { config } from './config.js'
import { renderMarkdown, readMinutes, excerptFrom, slugify } from './util.js'
import { defaultResources } from '../src/data/resourcesDefaults.js'
import { styleFromBackground } from '../src/data/resourceStyles.js'
import { seedPosts } from './seed-posts.js'
import { defaultAnnouncements } from '../src/data/announcementDefaults.js'
import { defaultTeam, groupTeam } from '../src/data/teamDefaults.js'
import { defaultTestimonials } from '../src/data/testimonialDefaults.js'
import { seedBranches } from './seeds/branches.js'
import { defaultProducts } from '../src/data/productCatalog.js'

const here = path.dirname(fileURLToPath(import.meta.url))

async function main() {
  const { database, ...conn } = config.db

  // Local development: create the database if the user may. On shared hosting it already exists (created in hPanel).
  try {
    const admin = await mysql.createConnection(conn)
    await admin.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`)
    await admin.end()
  } catch (err) {
    console.log(`(skipping CREATE DATABASE: ${err.code || err.message})`)
  }

  const db = await mysql.createConnection({ ...config.db, multipleStatements: true })
  const schema = await fs.readFile(path.join(here, 'schema.sql'), 'utf8')
  await db.query(schema)
  console.log(`✓ Schema applied to "${database}"`)

  const [[{ n: resourceCount }]] = await db.query('SELECT COUNT(*) AS n FROM resources')
  if (resourceCount === 0) {
    let order = 0
    for (const [tab, items] of Object.entries(defaultResources)) {
      for (const r of items) {
        await db.query(
          `INSERT INTO resources (tab, tag, title, description, meta, views, button_text, video_id, start_at, url, style, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [tab, r.tag, r.title, r.desc, r.meta, r.views || null, r.btnText, r.videoId || null, r.startAt || null, r.url || null, r.videoId ? 'thumbnail' : styleFromBackground(r.bg), order++],
        )
      }
    }
    console.log(`✓ Seeded ${order} social & resource cards`)
  }

  const [[{ n: annCount }]] = await db.query('SELECT COUNT(*) AS n FROM announcements')
  if (annCount === 0) {
    for (const [i, a] of defaultAnnouncements.entries()) {
      await db.query('INSERT INTO announcements (text, url, sort_order) VALUES (?, ?, ?)', [a.text, a.url, i])
    }
    console.log(`✓ Seeded ${defaultAnnouncements.length} live update messages`)
  }

  // Team sections (Founders / Core Committee / Key Leaders) came later: add the column and place the existing
  // people once. From then on the section and order are managed in the admin portal.
  const [[hasCategory]] = await db.query("SHOW COLUMNS FROM team_members LIKE 'category'")
  if (!hasCategory) {
    const [people] = await db.query('SELECT id, name FROM team_members ORDER BY sort_order, id')
    await db.query("ALTER TABLE team_members ADD COLUMN category VARCHAR(20) NOT NULL DEFAULT 'leader' AFTER tag")
    let order = 0
    for (const section of groupTeam(people)) {
      for (const m of section.members) {
        await db.query('UPDATE team_members SET category = ?, sort_order = ? WHERE id = ?', [section.id, order++, m.id])
      }
    }
    console.log(`✓ Sorted ${people.length} team members into sections`)
  }

  const [[{ n: teamCount }]] = await db.query('SELECT COUNT(*) AS n FROM team_members')
  if (teamCount === 0) {
    for (const [i, m] of defaultTeam.entries()) {
      await db.query(
        'INSERT INTO team_members (name, designation, bio, category, spotlight, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
        [m.name, m.designation, m.bio, m.category, m.spotlight ? 1 : 0, i],
      )
    }
    console.log(`✓ Seeded ${defaultTeam.length} leadership team members`)
  }

  const [[{ n: testimonialCount }]] = await db.query('SELECT COUNT(*) AS n FROM testimonials')
  if (testimonialCount === 0) {
    for (const [i, t] of defaultTestimonials.entries()) {
      await db.query(
        'INSERT INTO testimonials (name, role, city, product, quote, stars, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [t.name, t.role, t.city, t.product, t.quote, t.stars, i],
      )
    }
    console.log(`✓ Seeded ${defaultTestimonials.length} testimonials`)
  }

  const [[{ n: branchCount }]] = await db.query('SELECT COUNT(*) AS n FROM branches')
  if (branchCount === 0) {
    for (const [i, b] of seedBranches.entries()) {
      await db.query(
        'INSERT INTO branches (region, city, pincode, kind, person, reports_to, email, address, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [b.region, b.city, b.pincode || null, b.kind, b.person || null, b.reportsTo || null, b.email || null, b.address, i],
      )
    }
    console.log(`✓ Seeded ${seedBranches.length} branches`)
  }

  const [[{ n: productCount }]] = await db.query('SELECT COUNT(*) AS n FROM products')
  if (productCount === 0) {
    const order = { loan: 0, insurance: 0 }
    for (const p of defaultProducts) {
      const { slug, kind, ...data } = p
      await db.query('INSERT INTO products (slug, kind, data, sort_order) VALUES (?, ?, ?, ?)', [slug, kind, JSON.stringify(data), order[kind]++])
    }
    console.log(`✓ Seeded ${defaultProducts.length} loan & insurance products`)
  }

  // Products added to the defaults after a site went live: each is inserted once, after the product named,
  // and remembered, so deleting it later in the admin portal is respected.
  const LATER_PRODUCTS = [{ slug: '/lease-rental-discounting', after: '/loan-against-property' }]
  const [[addedRow]] = await db.query("SELECT value FROM settings WHERE name = 'products_added'")
  const added = addedRow ? JSON.parse(addedRow.value) : []
  for (const { slug, after } of LATER_PRODUCTS.filter((x) => !added.includes(x.slug))) {
    const product = defaultProducts.find((p) => p.slug === slug)
    const [[exists]] = await db.query('SELECT id FROM products WHERE slug = ?', [slug])
    if (product && !exists) {
      const { slug: _s, kind, ...data } = product
      const [[prev]] = await db.query('SELECT sort_order FROM products WHERE slug = ? AND kind = ?', [after, kind])
      const [[last]] = await db.query('SELECT COALESCE(MAX(sort_order), -1) AS n FROM products WHERE kind = ?', [kind])
      const order = prev ? prev.sort_order + 1 : last.n + 1
      await db.query('UPDATE products SET sort_order = sort_order + 1 WHERE kind = ? AND sort_order >= ?', [kind, order])
      await db.query('INSERT INTO products (slug, kind, data, sort_order) VALUES (?, ?, ?, ?)', [slug, kind, JSON.stringify(data), order])
      console.log(`✓ Added new product ${product.name}`)
    }
    added.push(slug)
  }
  await db.query("INSERT INTO settings (name, value) VALUES ('products_added', ?) ON DUPLICATE KEY UPDATE value = VALUES(value)", [JSON.stringify(added)])

  // Rewritten page text in the defaults, copied to the live product once. Only if the page still has the
  // original wording (checked on two fields), so text already changed in the admin portal is never overwritten.
  const CONTENT_UPDATES = [
    { id: 'pl-bl-2026-12', slug: '/personal-loan', was: { heroTitleEm: 'Life’s Big Moments', guide: 'What is a personal loan?' }, fields: ['heroTag', 'heroTitle', 'heroTitleEm', 'heroDesc', 'guide'] },
    { id: 'pl-bl-2026-12', slug: '/business-loan', was: { heroTitleEm: 'Fuel Your Growth', guide: 'Choosing the right business loan' }, fields: ['guide'] },
  ]
  const [[updatesRow]] = await db.query("SELECT value FROM settings WHERE name = 'content_updates'")
  const doneUpdates = updatesRow ? JSON.parse(updatesRow.value) : []
  for (const u of CONTENT_UPDATES.filter((x) => !doneUpdates.includes(`${x.id}${x.slug}`))) {
    const [[row]] = await db.query('SELECT id, data FROM products WHERE slug = ?', [u.slug])
    const fresh = defaultProducts.find((p) => p.slug === u.slug)
    if (row && fresh) {
      const data = typeof row.data === 'string' ? JSON.parse(row.data) : row.data
      if (data.heroTitleEm === u.was.heroTitleEm && data.guide?.[0]?.heading === u.was.guide) {
        for (const f of u.fields) data[f] = fresh[f]
        await db.query('UPDATE products SET data = ? WHERE id = ?', [JSON.stringify(data), row.id])
        console.log(`✓ Updated the page text of ${u.slug}`)
      } else {
        console.log(`(kept ${u.slug}: its text was already changed in the admin portal)`)
      }
    }
    doneUpdates.push(`${u.id}${u.slug}`)
  }
  await db.query("INSERT INTO settings (name, value) VALUES ('content_updates', ?) ON DUPLICATE KEY UPDATE value = VALUES(value)", [JSON.stringify(doneUpdates)])

  const [[{ n: postCount }]] = await db.query('SELECT COUNT(*) AS n FROM posts')
  if (postCount === 0) {
    for (const p of seedPosts) {
      await db.query(
        `INSERT INTO posts (title, slug, excerpt, content_md, content_html, category, tags, read_minutes, seo_title, seo_description, status, published_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', UTC_TIMESTAMP())`,
        [p.title, slugify(p.title), excerptFrom(p.content_md), p.content_md, renderMarkdown(p.content_md), p.category, p.tags, readMinutes(p.content_md), p.seo_title, p.seo_description],
      )
    }
    console.log(`✓ Seeded ${seedPosts.length} starter blog posts`)
  }

  await db.end()
  console.log('Done. Create your first admin with: npm run admin:create -- --email you@parkersconsultings.com --name "Your Name"')
}

main().catch((err) => {
  console.error('Migration failed:', err.message)
  process.exit(1)
})
