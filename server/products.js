// Live loan & insurance products (admin portal → Products), cached briefly for page meta tags and the sitemap.
import { query } from './db.js'
import { defaultProducts } from '../src/data/productCatalog.js'

let cache = null
let cachedAt = 0
const TTL = 60 * 1000

const fromRow = (r) => ({ ...JSON.parse(r.data), slug: r.slug, kind: r.kind })

/** Visible products in display order (loans first). Falls back to the built-in defaults if the table is empty. */
export async function getActiveProducts() {
  if (cache && Date.now() - cachedAt < TTL) return cache
  const rows = await query("SELECT slug, kind, data FROM products WHERE is_active = 1 ORDER BY FIELD(kind, 'loan', 'insurance'), sort_order, id")
  const [{ n }] = await query('SELECT COUNT(*) AS n FROM products')
  cache = n === 0 ? defaultProducts : rows.map(fromRow)
  cachedAt = Date.now()
  return cache
}

/** Product page by slug without the leading slash (e.g. "home-loan"), or null. */
export async function findProduct(id) {
  const list = await getActiveProducts()
  return list.find((p) => p.slug === `/${id}`) || null
}

export function invalidateProducts() {
  cache = null
}

export { fromRow as productFromRow }
