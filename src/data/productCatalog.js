// Loan & insurance products: one record per product holds its card copy and its full page content.
// The website reads live products from /api/products (edited in the admin portal); these defaults
// seed the database and are shown if the API is unavailable.
import { loanCategories, insuranceCategories } from '../categoryData.js'
import { loanProducts, coverProducts } from './productCards.js'

export const PRODUCT_GROUPS = {
  loan: ['Property', 'Personal', 'Business'],
  insurance: ['Health & Accident', 'Life', 'Business & Assets'],
}

// Icons available on the website (see Icon in App.jsx)
export const PRODUCT_ICONS = ['home', 'user', 'briefcase', 'car', 'shield', 'heart', 'percent', 'award', 'clock', 'star']

// Addresses used by other pages, the admin, the API or legacy redirects: products can't use these.
export const RESERVED_SLUGS = [
  '/', '/products', '/about-us', '/dsa', '/loan', '/insurance', '/blog', '/contact', '/team', '/emi-calculator',
  '/privacy-policy', '/grievance-redressal-mechanism', '/gallery', '/admin', '/api', '/uploads', '/assets',
  '/sitemap.xml', '/robots.txt', '/favicon.ico',
]

const merge = (kind, categories, cards) => categories.map((c) => {
  const card = cards.find((x) => x.slug === c.slug) || {}
  const { id: _id, type: _type, ...page } = c
  return {
    kind,
    slug: c.slug,
    name: c.name,
    shortName: card.name && card.name !== c.name ? card.name : '',
    group: card.group || PRODUCT_GROUPS[kind][0],
    tag: card.tag || '',
    cardDesc: card.desc || c.shortDesc || '',
    features: card.features || [],
    ...page,
    icon: card.icon || c.icon || 'briefcase',
  }
})

export const defaultProducts = [
  ...merge('loan', loanCategories, loanProducts),
  ...merge('insurance', insuranceCategories, coverProducts),
]

/** Turns a product list into the shapes the website uses (cards, menus, pages by slug). */
export function buildCatalog(products) {
  const card = (p) => ({ name: p.shortName || p.name, slug: p.slug, desc: p.cardDesc, icon: p.icon, features: p.features || [], tag: p.tag, group: p.group })
  const page = (p) => {
    const { kind, shortName: _s, group: _g, tag: _t, cardDesc: _c, features: _f, ...rest } = p
    return { ...rest, id: p.slug.slice(1), type: kind }
  }
  const loans = products.filter((p) => p.kind === 'loan')
  const cover = products.filter((p) => p.kind === 'insurance')
  const loanPages = loans.map(page)
  const coverPages = cover.map(page)
  return {
    loanProducts: loans.map(card),
    coverProducts: cover.map(card),
    loanCategories: loanPages,
    insuranceCategories: coverPages,
    allCategoriesMap: Object.fromEntries([...loanPages, ...coverPages].map((c) => [c.id, c])),
  }
}

export const defaultCatalog = buildCatalog(defaultProducts)
