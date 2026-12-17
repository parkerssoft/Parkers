// Per-page SEO: title, meta description, canonical URL, Open Graph tags and JSON-LD structured data.
import { legalPages } from './data/legalPages.js'
// SITE_URL must be the live domain so canonical links and sitemap entries are correct.
// import.meta.env exists in the Vite build; process.env when the server imports this file for HTML meta injection
const ENV_SITE_URL = (import.meta.env && import.meta.env.VITE_SITE_URL) || (typeof process !== 'undefined' && process.env && process.env.SITE_URL) || ''
export const SITE_URL = (ENV_SITE_URL || 'https://parkersconsultings.com').replace(/\/$/, '')

const ORGANIZATION = {
  '@context': 'https://schema.org',
  '@type': 'FinancialService',
  name: 'Parker’s Consulting & Ventures Private Limited',
  url: SITE_URL,
  logo: `${SITE_URL}/icon-512.png`,
  telephone: '+91-8359077000',
  email: 'info@parkersconsultings.com',
  foundingDate: '2004',
  areaServed: 'IN',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Apollo Square, Race Course Road, Janjeerwala Square',
    addressLocality: 'Indore',
    addressRegion: 'Madhya Pradesh',
    postalCode: '452003',
    addressCountry: 'IN',
  },
  sameAs: [
    'https://www.youtube.com/@ParkersConsulting',
    'https://www.linkedin.com/company/parkers-consulting-ventures-private-limited-official/',
    'https://www.instagram.com/parkers_consultings/',
    'https://www.facebook.com/parkersheadoffice/',
    'https://x.com/InfoParkerscon1',
  ],
}

export const PAGE_SEO = {
  '/': {
    title: 'Parker’s Consulting & Ventures Pvt Ltd | Loans & Insurance Advisory Since 2004',
    description: 'Compare home, business and personal loans and insurance from leading banks and insurers. Free expert advice, doorstep documentation and support across India.',
  },
  '/products': {
    title: 'All Loan & Insurance Products | Parker’s Consulting',
    description: 'Explore home loans, business loans, personal loans, loan against property, health, life, motor and business insurance, all compared for you by Parker’s.',
  },
  '/loan': {
    title: 'Loans: Home, Business, Personal, LAP & More | Parker’s',
    description: 'Compare loan offers from leading private, public sector and small finance banks. Zero advisory fee for borrowers and end-to-end support till disbursal.',
  },
  '/insurance': {
    title: 'Insurance: Health, Term Life, Motor & Business | Parker’s',
    description: 'Compare health, term life, motor, travel and business insurance from India’s leading insurers, with free advice and claim support from Parker’s.',
  },
  '/about-us': {
    title: 'About Parker’s Consulting & Ventures Pvt Ltd | Since 2004, Indore',
    description: 'Headquartered in Indore, Parker’s has helped borrowers and businesses across India find the right loans and insurance since 2004. Meet our story and team.',
  },
  '/dsa': {
    title: 'Become a DSA Partner | Loan & Insurance Channel Partner | Parker’s',
    description: 'Partner with Parker’s as a DSA or channel partner. Access leading banks and insurers, transparent payouts, CRM tracking and dedicated support.',
  },
  '/blog': {
    title: 'Loan & Insurance Guides and News | Parker’s Journal',
    description: 'Practical guides on home loans, business finance, credit scores, insurance and smart borrowing from the advisors at Parker’s.',
  },
  '/contact': {
    title: 'Contact Parker’s | Talk to a Loan & Insurance Advisor',
    description: 'Call, email or request a callback from Parker’s advisors. Free consultation for loans and insurance. Corporate office: Apollo Square, Indore.',
  },
  '/team': {
    title: 'Our Leadership Team | Parker’s Consulting & Ventures Pvt Ltd',
    description: 'Meet the leadership team behind Parker’s Consulting & Ventures Pvt Ltd and their experience in banking, lending and financial services.',
  },
}

function setMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function setCanonical(href) {
  let el = document.head.querySelector('link[rel="canonical"]')
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', 'canonical')
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

function setJsonLd(data) {
  document.head.querySelectorAll('script[data-seo="jsonld"]').forEach((s) => s.remove())
  data.forEach((item) => {
    const s = document.createElement('script')
    s.type = 'application/ld+json'
    s.dataset.seo = 'jsonld'
    s.textContent = JSON.stringify(item)
    document.head.appendChild(s)
  })
}

/** Applies SEO tags for a route. `category` is a loan/insurance category object when on a category page. */
export function applySeo(path, category) {
  const page = category?.seo || PAGE_SEO[path] || PAGE_SEO['/']
  const url = `${SITE_URL}${path === '/' ? '/' : path}`

  document.title = page.title
  setMeta('name', 'description', page.description)
  setCanonical(url)
  setMeta('property', 'og:type', 'website')
  setMeta('property', 'og:site_name', 'Parker’s Consulting & Ventures Pvt Ltd')
  setMeta('property', 'og:title', page.title)
  setMeta('property', 'og:description', page.description)
  setMeta('property', 'og:url', url)
  setMeta('name', 'twitter:card', 'summary')

  const jsonLd = [ORGANIZATION]
  if (category) {
    jsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: category.type === 'loan' ? 'Loans' : 'Insurance', item: `${SITE_URL}/${category.type === 'loan' ? 'loan' : 'insurance'}` },
        { '@type': 'ListItem', position: 3, name: category.name, item: url },
      ],
    })
  }
  setJsonLd(jsonLd)
}

/** SEO for a blog article (called once the article has loaded). */
export function applyPostSeo(post) {
  const url = `${SITE_URL}/blog/${post.slug}`
  const title = post.seo_title || `${post.title} | Parker’s Journal`
  const description = post.seo_description || post.excerpt || ''
  document.title = title
  setMeta('name', 'description', description)
  setCanonical(url)
  setMeta('property', 'og:type', 'article')
  setMeta('property', 'og:title', title)
  setMeta('property', 'og:description', description)
  setMeta('property', 'og:url', url)
  if (post.cover_image) setMeta('property', 'og:image', post.cover_image.startsWith('http') ? post.cover_image : `${SITE_URL}${post.cover_image}`)
  setJsonLd([
    ORGANIZATION,
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: post.title,
      description,
      datePublished: post.published_at,
      dateModified: post.updated_at || post.published_at,
      author: { '@type': 'Organization', name: 'Parker’s Consulting & Ventures Pvt Ltd' },
      publisher: { '@type': 'Organization', name: 'Parker’s Consulting & Ventures Pvt Ltd', logo: { '@type': 'ImageObject', url: `${SITE_URL}/icon-512.png` } },
      mainEntityOfPage: url,
      ...(post.cover_image ? { image: post.cover_image.startsWith('http') ? post.cover_image : `${SITE_URL}${post.cover_image}` } : {}),
    },
  ])
}

// Legal pages and the EMI calculator page
for (const [slug, page] of Object.entries(legalPages)) PAGE_SEO[`/${slug}`] = page.seo
PAGE_SEO['/gallery'] = {
  title: 'Photo Gallery: Events & Achievements | Parker’s Consulting & Ventures Pvt Ltd',
  description: 'Photos from Parker’s events, partner meets, awards and offices across India.',
}
PAGE_SEO['/emi-calculator'] = {
  title: 'Loan EMI Calculator: Home, Personal & Business Loans | Parker’s',
  description: 'Free loan EMI calculator. Estimate your monthly EMI, total interest and total repayment for home, personal, business and car loans instantly.',
}
