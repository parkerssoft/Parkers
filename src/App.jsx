import { Suspense, createContext, lazy, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'framer-motion'
import { useInView } from 'react-intersection-observer'
import './App.css'
import parkerLogo from './assets/logo.webp'
import { buildCatalog, defaultCatalog } from './data/productCatalog.js'
import { apiGet, submitLead } from './api.js'
import { defaultResources } from './data/resourcesDefaults.js'
import { defaultAnnouncements } from './data/announcementDefaults.js'
import { INSURERS } from './categoryData.js'
import { LANGUAGES, applyLanguage, currentLanguage, resumeLanguage } from './translate.js'

/** The language the visitor reads the site in ('en' unless they picked another one). */
function useSiteLanguage() {
  const [lang, setLang] = useState(currentLanguage)
  useEffect(() => {
    const on = (e) => setLang(e.detail)
    window.addEventListener('site-language', on)
    return () => window.removeEventListener('site-language', on)
  }, [])
  return lang
}
import { defaultSiteSettings, mergeSiteSettings, telHref, whatsappHref } from './data/siteDefaults.js'
import { THUMBNAIL_STYLE, cardVideoId, youtubeThumb } from './data/resourceStyles.js'
import { GRIEVANCE_OFFICER, legalPages } from './data/legalPages.js'
import { defaultTeam, groupTeam, initialsOf } from './data/teamDefaults.js'
import { defaultTestimonials } from './data/testimonialDefaults.js'
import { applyPostSeo, applySeo } from './seo.js'
import { trackPageView } from './analytics.js'

// Heavier parts loaded on their own after the first paint, so the page responds sooner
const TestimonialSlider = lazy(() => import('./lazy/TestimonialSlider.jsx'))
const IndiaMapCard = lazy(() => import('./lazy/IndiaMapCard.jsx'))
const HeroTypewriter = lazy(() => import('./lazy/HeroTypewriter.jsx'))

// Clean scalable Icon component
const Icon = ({ name, size = 20 }) => {
  const paths = {
    arrow: <><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></>,
    chevronDown: <path d="m6 9 6 6 6-6" />,
    globe: <><circle cx="12" cy="12" r="10" /><path d="M2 12h20" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></>,
    home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v12h14V9" /><path d="M9 21v-7h6v7" /></>,
    briefcase: <><rect x="3" y="7" width="18" height="14" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M5 21a7 7 0 0 1 14 0" /></>,
    car: <><path d="m5 11 1.5-4.5A2 2 0 0 1 8.4 5h7.2a2 2 0 0 1 1.9 1.5L19 11" /><path d="M3 11h18v8H3zM7 19v2m10-2v2M3 15h3m12 0h3" /><circle cx="7" cy="15" r=".5" /><circle cx="17" cy="15" r=".5" /></>,
    shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" /></>,
    heart: <><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    menu: <><path d="M4 7h16M4 12h16M4 17h16" /></>,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    pin: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    phone: <><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.5 3a2 2 0 0 1-.6 1.7L7.1 10a16 16 0 0 0 6 6l1.6-1.9a2 2 0 0 1 1.7-.6l3 .5a2 2 0 0 1 1.6 1.9Z" /></>,
    mail: <><rect width="20" height="16" x="2" y="4" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" /></>,
    star: <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" fill="currentColor" stroke="none" />,
    percent: <><line x1="19" y1="5" x2="5" y2="19" /><circle cx="6.5" cy="6.5" r="2.5" /><circle cx="17.5" cy="17.5" r="2.5" /></>,
    clock: <><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></>,
    award: <><circle cx="12" cy="8" r="7" /><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" /></>,
    whatsapp: <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" fill="currentColor" stroke="none" />,
    youtube: <><path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z" /><polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" fill="currentColor" stroke="none" /></>,
    linkedin: <><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" /><rect x="2" y="9" width="4" height="12" /><circle cx="4" cy="4" r="2" /></>,
    instagram: <><rect x="2" y="2" width="20" height="20" rx="5" ry="5" /><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" /><line x1="17.5" y1="6.5" x2="17.51" y2="6.5" /></>,
    facebook: <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" /></>,
    moon: <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />,
    twitter: <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" fill="currentColor" stroke="none" />,
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name] || paths.arrow}
    </svg>
  )
}

// Insurance products linked in the footer (all products stay in the Insurance menu and /insurance page)
const FOOTER_INSURANCE = ['/health-insurance', '/term-life-insurance', '/motor-insurance', '/group-mediclaim', '/group-personal-accident', '/fire-insurance', '/travel-insurance']


// Partner bank logos (files in public/partner-logos)
const allPartnerLogos = [
  { name: 'HDFC Bank', file: 'HDFC_Bank.png' },
  { name: 'ICICI Bank', file: 'ICICI_Bank.png' },
  { name: 'Axis Bank', file: 'Axis_Bank.png' },
  { name: 'Kotak Mahindra Bank', file: 'Kotak_Mahindra_Bank.png' },
  { name: 'Bank of Baroda', file: 'Bank_of_Baroda.png' },
  { name: 'Punjab National Bank', file: 'Punjab_National_Bank.png' },
  { name: 'Union Bank of India', file: 'Union_Bank_of_India.png' },
  { name: 'Bank of Maharashtra', file: 'Bank_of_Maharashtra.png' },
  { name: 'UCO Bank', file: 'UCO_Bank.png' },
  { name: 'IDFC FIRST Bank', file: 'IDFC_FIRST_Bank.png' },
  { name: 'IndusInd Bank', file: 'IndusInd_Bank.png' },
  { name: 'YES Bank', file: 'YES_Bank.png' },
  { name: 'Federal Bank', file: 'Federal_Bank.png' },
  { name: 'RBL Bank', file: 'RBL_Bank.png' },
  { name: 'Bandhan Bank', file: 'Bandhan_Bank.png' },
  { name: 'DCB Bank', file: 'DCB_Bank.png' },
  { name: 'Karur Vysya Bank', file: 'Karur_Vysya_Bank.png' },
  { name: 'City Union Bank', file: 'City_Union_Bank.png' },
  { name: 'CSB Bank', file: 'CSB_Bank.png' },
  { name: 'Standard Chartered Bank', file: 'Standard_Chartered_Bank.png' },
  { name: 'DBS Bank', file: 'DBS_Bank.png' },
  { name: 'Deutsche Bank', file: 'Deutsche_Bank.png' },
  { name: 'AU Small Finance Bank', file: 'AU_Small_Finance_Bank.png' },
  { name: 'Equitas Small Finance Bank', file: 'Equitas_Small_Finance_Bank.png' },
  { name: 'Ujjivan Small Finance Bank', file: 'Ujjivan_Small_Finance_Bank.png' },
  { name: 'Jana Small Finance Bank', file: 'Jana_Small_Finance_Bank.png' },
  { name: 'ESAF Small Finance Bank', file: 'ESAF_Small_Finance_Bank.png' },
  { name: 'Suryoday Small Finance Bank', file: 'Suryoday_Small_Finance_Bank.png' },
  { name: 'Utkarsh Small Finance Bank', file: 'Utkarsh_Small_Finance_Bank.png' },
  { name: 'Unity Small Finance Bank', file: 'Unity_Small_Finance_Bank.png' },
  { name: 'Shivalik Small Finance Bank', file: 'Shivalik_Small_Finance_Bank.png' },
  { name: 'slice Small Finance Bank', file: 'slice_Small_Finance_Bank.png' },
]

// Website settings (top bar, contact details, social links), managed from /admin → Website settings
// Shared with page components (Contact page, loan pages) without passing props through every level
const SiteContext = createContext(defaultSiteSettings)
// Live loan & insurance products (admin portal → Products); defaults until the API answers
const CatalogContext = createContext({ ...defaultCatalog, ready: false })
const useCatalog = () => useContext(CatalogContext)
// Footer quick links (shown only while the product exists and is visible)
const FOOTER_LOANS = ['/home-loan', '/business-loan', '/personal-loan', '/loan-against-property', '/lease-rental-discounting', '/car-loan', '/education-loan', '/machinery-loan', '/working-capital', '/od-cc-dod']
const useSite = () => useContext(SiteContext)

/** Live products from the admin portal; the defaults stay until the API answers. */
function useProductCatalog() {
  const [catalog, setCatalog] = useState({ ...defaultCatalog, ready: false })
  useEffect(() => {
    let alive = true
    apiGet('/api/products')
      .then((rows) => {
        if (!alive) return
        if (Array.isArray(rows) && rows.length) setCatalog({ ...buildCatalog(rows), ready: true })
        else setCatalog((c) => ({ ...c, ready: true }))
      })
      .catch(() => alive && setCatalog((c) => ({ ...c, ready: true })))
    return () => { alive = false }
  }, [])
  return catalog
}

/** Website settings, and whether they have arrived from the server yet (or failed, leaving the defaults). */
function useSiteSettings() {
  const [site, setSite] = useState(defaultSiteSettings)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let alive = true
    apiGet('/api/settings')
      .then((s) => alive && s && setSite(mergeSiteSettings(s)))
      .catch(() => { /* keep defaults */ })
      .finally(() => alive && setReady(true))
    return () => { alive = false }
  }, [])
  return [site, ready]
}

const SOCIALS = [
  { key: 'facebook', label: 'Facebook', icon: 'facebook' },
  { key: 'x', label: 'X (Twitter)', icon: 'twitter' },
  { key: 'youtube', label: 'Official YouTube Channel', icon: 'youtube' },
  { key: 'linkedin', label: 'LinkedIn', icon: 'linkedin' },
  { key: 'instagram', label: 'Instagram', icon: 'instagram' },
]

/** Social icons: only networks with a saved link are shown, plus WhatsApp. */
function SocialLinks({ site, variant }) {
  const footer = variant === 'footer'
  const links = SOCIALS.filter((s) => site.social?.[s.key])
  return (
    <>
      {links.map((s) => (
        <a
          key={s.key}
          href={site.social[s.key]}
          target="_blank"
          rel="noopener noreferrer"
          className={footer ? `social-circle-btn ${s.key === 'x' ? 'twitter' : s.key}` : `${s.key === 'x' ? 'twitter' : s.key}-link`}
          aria-label={s.label}
          title={s.label}
        >
          <Icon name={s.icon} size={footer ? 16 : 13} />
        </a>
      ))}
      {site.whatsapp && (
        <a
          href={whatsappHref(site.whatsapp)}
          target="_blank"
          rel="noopener noreferrer"
          className={footer ? 'social-circle-btn whatsapp' : 'whatsapp-link'}
          aria-label="WhatsApp Support"
          title="WhatsApp Support"
        >
          <Icon name="whatsapp" size={footer ? 16 : 13} />
        </a>
      )}
    </>
  )
}

/** "Live Update" strip: hidden when switched off in the admin or when there are no messages. */
function AnnouncementBar({ site, go }) {
  const [items, setItems] = useState(defaultAnnouncements)
  useEffect(() => {
    let alive = true
    apiGet('/api/announcements')
      .then((rows) => alive && Array.isArray(rows) && setItems(rows))
      .catch(() => { /* keep defaults */ })
    return () => { alive = false }
  }, [])
  if (!site.liveUpdate?.enabled || !items.length) return null
  return (
    <div className="announcement-bar" aria-label="Current announcements">
      <span className="announcement-label">Live Update</span>
      <div className="announcement-window">
        <AnnouncementTrack go={go} items={items} />
      </div>
      {site.liveUpdate.ctaText && <a href="#contact">{site.liveUpdate.ctaText} <Icon name="arrow" size={13} /></a>}
    </div>
  )
}

// "Live Update" ticker (messages managed from /admin → Live Update)
function AnnouncementTrack({ go, items }) {

  // Speed stays constant however many messages there are (~55 characters per second)
  const seconds = Math.max(20, Math.round(items.reduce((n, a) => n + a.text.length + 8, 0) / 5.5))
  const message = (a, key, hidden) => {
    const inner = a.url ? (
      <a href={a.url} tabIndex={hidden ? -1 : undefined} onClick={a.url.startsWith('/') ? go(a.url) : undefined} target={/^https?:/.test(a.url) ? '_blank' : undefined} rel={/^https?:/.test(a.url) ? 'noreferrer' : undefined}>{a.text}</a>
    ) : a.text
    return [<span key={key}>{inner}</span>, <i key={key + '-star'}>★</i>]
  }
  // The list is rendered twice so the -50% scroll animation loops seamlessly
  return (
    <div className="announcement-track" style={{ animationDuration: `${seconds}s` }}>
      {items.map((a, i) => message(a, `a${i}`, false))}
      <span className="announcement-copy" aria-hidden="true">{items.map((a, i) => message(a, `b${i}`, true))}</span>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Blog (content managed from /admin → Blog)
// ---------------------------------------------------------------------------
const formatDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '')
const BLOG_ICONS = { 'Home Loans': 'home', 'Business Finance': 'briefcase', Insurance: 'shield' }

function BlogList({ go }) {
  const [state, setState] = useState({ loading: true, posts: [], error: false })
  useEffect(() => {
    let alive = true
    apiGet('/api/posts?limit=24')
      .then((d) => alive && setState({ loading: false, posts: d.posts, error: false }))
      .catch(() => alive && setState({ loading: false, posts: [], error: true }))
    return () => { alive = false }
  }, [])

  return (
    <section className="section-pad">
      {state.loading && <p className="blog-status">Loading articles…</p>}
      {state.error && <p className="blog-status">Articles could not be loaded right now. Please try again shortly.</p>}
      {!state.loading && !state.error && state.posts.length === 0 && <p className="blog-status">New articles are on the way. Check back soon.</p>}
      <div className="article-grid">
        {state.posts.map((p, i) => (
          <article className="article-card" key={p.id}>
            {p.cover_image ? (
              <img className="article-cover" src={p.cover_image} alt="" loading="lazy" />
            ) : (
              <div className={`article-art ${['art-home', 'art-business', 'art-cover'][i % 3]}`}><Icon name={BLOG_ICONS[p.category] || 'award'} size={42} /></div>
            )}
            <span className="article-meta">{(p.category || 'Guide').toUpperCase()} · {p.read_minutes} MIN READ</span>
            <b>{p.title}</b>
            <small>{p.excerpt}</small>
            <a href={`/blog/${p.slug}`} onClick={go(`/blog/${p.slug}`)} className="article-link">Read Article <Icon name="arrow" size={14} /></a>
          </article>
        ))}
      </div>
    </section>
  )
}

function BlogPost({ slug, go }) {
  const [state, setState] = useState({ loading: true, post: null })
  useEffect(() => {
    let alive = true
    apiGet(`/api/posts/${encodeURIComponent(slug)}`)
      .then((post) => {
        if (!alive) return
        setState({ loading: false, post })
        applyPostSeo(post)
        trackPageView(`/blog/${post.slug}`)
      })
      .catch(() => {
        if (!alive) return
        setState({ loading: false, post: null })
        applySeo('/blog')
      })
    return () => { alive = false }
  }, [slug])

  const { loading, post } = state
  return (
    <div className="inner-page">
      <section className="page-hero blog-post-hero">
        <div className="page-hero-inner">
          <nav className="category-breadcrumb blog-breadcrumb" aria-label="Breadcrumb">
            <a href="/" onClick={go('/')}>Home</a><span>›</span>
            <a href="/blog" onClick={go('/blog')}>Blog</a>
            {post && <><span>›</span><span>{post.category || 'Article'}</span></>}
          </nav>
          {loading ? <h1>Loading…</h1> : post ? (
            <>
              <div className="eyebrow eyebrow-light"><span></span> {(post.category || 'Guide').toUpperCase()}</div>
              <h1>{post.title}</h1>
              <p className="blog-post-meta">{formatDate(post.published_at)} · {post.read_minutes} min read{post.author ? ` · ${post.author}` : ''}</p>
            </>
          ) : (
            <>
              <h1>Article not found</h1>
              <p>This article may have been moved or unpublished.</p>
            </>
          )}
        </div>
      </section>
      <section className="section-pad blog-post-body">
        {post ? (
          <article className="blog-article">
            {post.cover_image && <img className="blog-article-cover" src={post.cover_image} alt="" />}
            {/* content_html is sanitised on the server when the post is saved */}
            <div className="blog-content" dangerouslySetInnerHTML={{ __html: post.content_html }} />
            <aside className="blog-cta">
              <div>
                <b>Talk to a Parker’s advisor</b>
                <p>Free, unbiased advice and live offers from leading banks and insurers.</p>
              </div>
              <a href="#contact" className="button button-gold">Check Free Eligibility <Icon name="arrow" size={16} /></a>
            </aside>
          </article>
        ) : !loading && (
          <a href="/blog" onClick={go('/blog')} className="button button-gold">Browse all articles <Icon name="arrow" size={16} /></a>
        )}
      </section>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Legal pages (Privacy Policy, Grievance Redressal) & standalone EMI calculator
// ---------------------------------------------------------------------------
function LegalPage({ page }) {
  const linkify = (text) =>
    text.split(/(info@parkersconsultings\.com|kk\.sharma@parkersconsultings\.com|1800 1200 130)/).map((part, i) =>
      /@/.test(part) ? <a key={i} href={`mailto:${part}`}>{part}</a>
        : part === '1800 1200 130' ? <a key={i} href="tel:18001200130">{part}</a>
        : part,
    )
  return (
    <div className="inner-page">
      <section className="page-hero">
        <div className="page-hero-inner">
          <div className="eyebrow eyebrow-light"><span></span> PARKER’S CONSULTINGS</div>
          <h1>{page.title}</h1>
          <p>{page.lede}</p>
        </div>
      </section>
      <section className="section-pad legal-body">
        <article className="legal-article">
          {page.updated && <p className="legal-updated">Last updated: {page.updated}</p>}
          {page.sections.map((s, i) => (
            <section key={i}>
              {s.heading && <h2>{s.heading}</h2>}
              {s.subheading && <h3>{s.subheading}</h3>}
              {s.paragraphs?.map((p, j) => <p key={j}>{linkify(p)}</p>)}
              {s.list && <ul>{s.list.map((li, j) => <li key={j}>{linkify(li)}</li>)}</ul>}
              {s.after?.map((p, j) => <p key={`a${j}`}>{linkify(p)}</p>)}
              {s.list2 && <ul>{s.list2.map((li, j) => <li key={j}>{linkify(li)}</li>)}</ul>}
              {s.officer && (
                <dl className="legal-officer">
                  <div><dt>Name</dt><dd>{GRIEVANCE_OFFICER.name}</dd></div>
                  <div><dt>Email</dt><dd><a href={`mailto:${GRIEVANCE_OFFICER.email}`}>{GRIEVANCE_OFFICER.email}</a></dd></div>
                  <div><dt>Toll-free</dt><dd><a href="tel:18001200130">{GRIEVANCE_OFFICER.phone}</a></dd></div>
                  <div><dt>Office address</dt><dd>{GRIEVANCE_OFFICER.address}</dd></div>
                </dl>
              )}
            </section>
          ))}
          {page.title === 'Privacy Policy' && (
            <section>
              <h2>11. Contact us and Grievance Officer</h2>
              <p>For any question or complaint about this policy or your personal data, contact:</p>
              <dl className="legal-officer">
                <div><dt>Grievance Officer</dt><dd>{GRIEVANCE_OFFICER.name}</dd></div>
                <div><dt>Email</dt><dd><a href={`mailto:${GRIEVANCE_OFFICER.email}`}>{GRIEVANCE_OFFICER.email}</a> or <a href="mailto:info@parkersconsultings.com">info@parkersconsultings.com</a></dd></div>
                <div><dt>Toll-free</dt><dd><a href="tel:18001200130">{GRIEVANCE_OFFICER.phone}</a></dd></div>
                <div><dt>Address</dt><dd>{GRIEVANCE_OFFICER.address}</dd></div>
              </dl>
              <p>See also our <a href="/grievance-redressal-mechanism">Grievance Redressal Mechanism</a>.</p>
            </section>
          )}
        </article>
      </section>
    </div>
  )
}

function EmiCalculatorPage() {
  return (
    <div className="inner-page">
      <section className="page-hero">
        <div className="page-hero-inner">
          <div className="eyebrow eyebrow-light"><span></span> FREE TOOL</div>
          <h1>Loan EMI Calculator</h1>
          <p>Estimate the monthly EMI, total interest and total repayment for a home, personal, business or car loan in seconds.</p>
        </div>
      </section>
      <EmiCalculator />
      <section className="category-guide-section">
        <div className="category-guide">
          <div className="eyebrow"><span></span> HOW IT WORKS</div>
          <h2>Understanding your <em>loan EMI</em></h2>
          <div className="category-guide-grid">
            <article>
              <h3>What is an EMI?</h3>
              <p>An Equated Monthly Instalment (EMI) is the fixed amount you pay your lender every month until the loan is repaid. Each EMI has two parts: interest on the outstanding balance and repayment of principal. In the early years, a larger share of the EMI goes towards interest.</p>
            </article>
            <article>
              <h3>How the EMI is calculated</h3>
              <p>EMI = P × r × (1 + r)ⁿ ÷ ((1 + r)ⁿ − 1), where P is the loan amount, r is the monthly interest rate (annual rate ÷ 12 ÷ 100) and n is the number of monthly instalments. The calculator applies this formula instantly as you move the sliders.</p>
            </article>
            <article>
              <h3>How to lower your EMI</h3>
              <p>A longer tenure lowers the EMI but increases total interest. A larger down payment, a better credit score and comparing offers from several lenders can all reduce your cost. Parker’s advisors compare live offers from leading banks for you, free of charge.</p>
            </article>
          </div>
          <p className="legal-updated" style={{ marginTop: 24 }}>Results are indicative. Your actual rate, EMI and eligibility are decided by the lender based on your profile.</p>
        </div>
      </section>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Photo gallery (photos managed from /admin → Gallery)
// ---------------------------------------------------------------------------
function useGallery(album = '') {
  const [state, setState] = useState({ loading: true, photos: [], albums: [], total: 0, error: false })
  useEffect(() => {
    let alive = true
    apiGet(`/api/gallery${album ? `?album=${encodeURIComponent(album)}` : ''}`)
      .then((d) => alive && setState({ loading: false, photos: d.photos, albums: d.albums, total: d.total, error: false }))
      .catch(() => alive && setState((s) => ({ ...s, loading: false, error: true })))
    return () => { alive = false }
  }, [album])
  return state
}

/** Full-screen photo viewer with previous/next (buttons, arrow keys, swipe). */
function Lightbox({ photos, index, onClose, onIndex }) {
  const touchX = useRef(null)
  const photo = photos[index]
  const prev = useCallback(() => onIndex((index - 1 + photos.length) % photos.length), [index, photos.length, onIndex])
  const next = useCallback(() => onIndex((index + 1) % photos.length), [index, photos.length, onIndex])
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft') prev()
      if (e.key === 'ArrowRight') next()
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose, prev, next])
  if (!photo) return null
  return (
    <div
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={photo.caption || 'Photo'}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX }}
      onTouchEnd={(e) => {
        if (touchX.current == null) return
        const dx = e.changedTouches[0].clientX - touchX.current
        if (Math.abs(dx) > 50) (dx > 0 ? prev : next)()
        touchX.current = null
      }}
    >
      <button type="button" className="lightbox-close" onClick={onClose} aria-label="Close"><Icon name="close" size={22} /></button>
      {photos.length > 1 && <button type="button" className="lightbox-nav lightbox-prev" onClick={prev} aria-label="Previous photo">‹</button>}
      <figure className="lightbox-figure">
        <img src={photo.image} alt={photo.caption || ''} />
        <figcaption>
          {photo.caption && <b>{photo.caption}</b>}
          <span>{photo.album ? `${photo.album} · ` : ''}{index + 1} / {photos.length}</span>
        </figcaption>
      </figure>
      {photos.length > 1 && <button type="button" className="lightbox-nav lightbox-next" onClick={next} aria-label="Next photo">›</button>}
    </div>
  )
}

function PhotoTile({ photo, onOpen }) {
  return (
    <button type="button" className="photo-tile" onClick={onOpen} aria-label={photo.caption ? `View photo: ${photo.caption}` : 'View photo'}>
      <img src={photo.thumb || photo.image} alt={photo.caption || ''} loading="lazy" />
      {(photo.caption || photo.album) && (
        <span className="photo-tile-caption">
          {photo.album && <small>{photo.album}</small>}
          {photo.caption}
        </span>
      )}
    </button>
  )
}

/** Home page: the 3 latest photos plus a link to the full gallery. */
function GalleryPreview({ go }) {
  const { loading, photos, total } = useGallery()
  const [open, setOpen] = useState(null)
  const shown = photos.slice(0, 3)
  if (loading) return <p className="blog-status">Loading photos…</p>
  if (!shown.length) return <p className="blog-status">Photos from our events and achievements are coming soon.</p>
  return (
    <div className="gallery-preview">
      <div className="photo-grid photo-grid-preview">
        {shown.map((p, i) => <PhotoTile key={p.id} photo={p} onOpen={() => setOpen(i)} />)}
      </div>
      <div className="gallery-preview-cta">
        <a href="/gallery" onClick={go('/gallery')} className="button button-gold">
          View all photos{total > 3 ? ` (${total})` : ''} <Icon name="arrow" size={16} />
        </a>
      </div>
      {open !== null && <Lightbox photos={shown} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
    </div>
  )
}

/** /gallery: all photos with album filters. */
function GalleryPage() {
  const [album, setAlbum] = useState('')
  const { loading, photos, albums, error } = useGallery(album)
  const [open, setOpen] = useState(null)
  return (
    <div className="inner-page">
      <section className="page-hero">
        <div className="page-hero-inner">
          <div className="eyebrow eyebrow-light"><span></span> PARKER’S CONSULTINGS</div>
          <h1>Photo Gallery</h1>
          <p>Moments from our events, partner meets, achievements and offices across India.</p>
        </div>
      </section>
      <section className="section-pad">
        {albums.length > 0 && (
          <div className="showcase-chips gallery-albums" role="toolbar" aria-label="Albums">
            <button type="button" className={album === '' ? 'active' : ''} onClick={() => setAlbum('')}>All</button>
            {albums.map((a) => (
              <button type="button" key={a.album} className={album === a.album ? 'active' : ''} onClick={() => setAlbum(a.album)}>
                {a.album} <span className="gallery-count">{a.n}</span>
              </button>
            ))}
          </div>
        )}
        {loading && <p className="blog-status">Loading photos…</p>}
        {error && <p className="blog-status">Photos could not be loaded right now. Please try again shortly.</p>}
        {!loading && !error && photos.length === 0 && <p className="blog-status">No photos here yet.</p>}
        <div className="photo-grid">
          {photos.map((p, i) => <PhotoTile key={p.id} photo={p} onOpen={() => setOpen(i)} />)}
        </div>
        {open !== null && <Lightbox photos={photos} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
      </section>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Leadership team (managed from /admin → Leadership & Companies)
// ---------------------------------------------------------------------------
function useTeam() {
  const [team, setTeam] = useState(defaultTeam)
  useEffect(() => {
    let alive = true
    apiGet('/api/team')
      .then((rows) => alive && Array.isArray(rows) && setTeam(rows))
      .catch(() => { /* keep defaults */ })
    return () => { alive = false }
  }, [])
  return team
}

/**
 * Plain text from the admin portal shown with simple formatting:
 * a blank line starts a new paragraph, lines starting with "- " become a bullet list
 * ("Label: text" shows the label in bold), and a line wrapped in **double stars** is a bold closing line.
 */
// A guide box that shows its first lines and opens smoothly on "Read more".
const GUIDE_CLOSED_HEIGHT = 156
function GuideCard({ heading, body }) {
  const inner = useRef(null)
  const card = useRef(null)
  const [full, setFull] = useState(0)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const el = inner.current
    if (!el) return undefined
    const measure = () => setFull(el.scrollHeight)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [body])
  const long = full > GUIDE_CLOSED_HEIGHT + 30
  const height = !long ? 'none' : (open ? full : GUIDE_CLOSED_HEIGHT)
  return (
    <article ref={card} className={`guide-card${long ? ' is-long' : ''}${open ? ' is-open' : ''}`}>
      <h3>{heading}</h3>
      <div className="guide-card-body" style={{ maxHeight: height }}>
        <div ref={inner}><RichText text={body} /></div>
      </div>
      {long && (
        <button type="button" className="guide-card-toggle" aria-expanded={open} onClick={() => {
          // keep the boxes beside this one at their current height while it is open
          const others = [...(card.current?.parentElement?.children || [])].filter((el) => el !== card.current)
          if (!open) others.forEach((el) => { if (!el.style.height) el.style.height = `${el.offsetHeight}px` })
          else others.forEach((el) => { if (!el.classList.contains('is-open')) el.style.height = '' })
          setOpen(!open)
        }}>
          {open ? 'Show less' : 'Read more'}
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      )}
    </article>
  )
}

function RichText({ text = '', className }) {
  const blocks = String(text).replace(/\r\n/g, '\n').split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean)
  const out = []
  for (const [i, block] of blocks.entries()) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean)
    let para = []
    let list = []
    const flushPara = () => {
      if (!para.length) return
      const t = para.join(' ')
      const bold = /^\*\*(.+)\*\*$/.exec(t)
      out.push(bold ? <p className="rich-tagline" key={`${i}-${out.length}`}>{bold[1]}</p> : <p key={`${i}-${out.length}`}>{t}</p>)
      para = []
    }
    const flushList = () => {
      if (!list.length) return
      out.push(
        <ul className="rich-list" key={`${i}-${out.length}`}>
          {list.map((item) => {
            const m = /^([^:]{2,60}):\s+(.+)$/.exec(item)
            return <li key={item}>{m ? <><strong>{m[1]}:</strong> {m[2]}</> : item}</li>
          })}
        </ul>,
      )
      list = []
    }
    for (const line of lines) {
      const bullet = /^[-•]\s+(.+)$/.exec(line)
      if (bullet) { flushPara(); list.push(bullet[1]) } else { flushList(); para.push(line) }
    }
    flushPara()
    flushList()
  }
  return <div className={className ? `rich-text ${className}` : 'rich-text'}>{out}</div>
}

function TeamAvatar({ member, className }) {
  return member.photo
    ? <img className={`${className} has-photo`} src={member.photo} alt={member.name} loading="lazy" />
    : <div className={className}>{initialsOf(member.name)}</div>
}

function LeadershipSection({ team }) {
  const [tab, setTab] = useState('founder')
  const sections = groupTeam(team).filter((s) => s.members.length > 0)
  const shown = sections.find((s) => s.id === tab) || sections[0]
  if (!shown) return null

  return (
    <div className="core-team-section">
      <div className="section-heading-left">
        <div className="eyebrow"><span></span> LEADERSHIP &amp; GOVERNANCE</div>
        <h2>Board of Directors &amp; <em>Core Leadership</em></h2>
        <p>
          Decades of combined banking, risk underwriting, and financial technology leadership driving Parker’s pan-India growth.
        </p>
      </div>
      <div className="showcase-switch catalog-tabs team-tabs" role="tablist" aria-label="Leadership group">
        {sections.map((s) => (
          <button key={s.id} id={`team-tab-${s.id}`} type="button" role="tab" aria-selected={shown.id === s.id} aria-controls="team-panel" className={shown.id === s.id ? 'active' : ''} onClick={() => setTab(s.id)}>
            {shown.id === s.id && <motion.span layoutId="team-pill" className="showcase-pill" transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }} />}
            <span className="showcase-switch-label">{s.title} <small>{s.members.length}</small></span>
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={shown.id}
          id="team-panel"
          role="tabpanel"
          aria-labelledby={`team-tab-${shown.id}`}
          className={`core-team-grid team-group-${shown.id}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          {shown.members.map((m) => (
            <div className="core-team-card" key={m.id || m.name}>
              <div className="team-card-top">
                <TeamAvatar member={m} className="team-avatar" />
                <div className="team-card-info">
                  <h3>{m.name}</h3>
                  {m.designation && <span>{m.designation}</span>}
                </div>
              </div>
              {m.bio && <p>{m.bio}</p>}
            </div>
          ))}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

// Shared submit logic for the site's enquiry forms. Reads named fields (name, phone, product, city, amount, message)
// from the form, sends them to the backend and reports progress.
function useLeadForm(source, { onSuccess, extra } = {}) {
  const [status, setStatus] = useState('idle') // idle | sending | sent | error
  const [error, setError] = useState('')

  const onSubmit = async (e) => {
    e.preventDefault()
    const form = e.currentTarget
    const fields = Object.fromEntries(new FormData(form).entries())
    const phone = String(fields.phone || '').replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '')
    if (!/^[6-9]\d{9}$/.test(phone)) {
      setStatus('error')
      setError('Please enter a valid 10-digit Indian mobile number.')
      return
    }
    setStatus('sending')
    setError('')
    try {
      await submitLead({ ...fields, ...(extra || {}), phone, source })
      setStatus('sent')
      form.reset()
      onSuccess?.()
    } catch (err) {
      setStatus('error')
      setError(err.message)
    }
  }

  return { status, error, sending: status === 'sending', onSubmit, reset: () => setStatus('idle') }
}

// "Check Free Eligibility" pop-up form, available on every page
function EligibilityModal({ open, initialProduct, onClose }) {
  const { loanProducts, coverProducts } = useCatalog()
  const [form, setForm] = useState({ name: '', phone: '', product: '', city: '', consent: true })
  const [status, setStatus] = useState('idle') // idle | sending | sent | error
  const [error, setError] = useState('')
  const firstField = useRef(null)

  useEffect(() => {
    if (!open) return
    if (initialProduct) {
      // Page names can be longer than option names ("Machinery & Equipment Loan" → "Machinery Loan")
      const names = [...loanProducts, ...coverProducts].map((p) => p.name).concat('Become a DSA Partner')
      const firstWord = initialProduct.split(/\s+/)[0].toLowerCase()
      const match = names.find((n) => n === initialProduct) || names.find((n) => n.toLowerCase().startsWith(firstWord))
      if (match) setForm((f) => ({ ...f, product: match }))
    }
    setStatus('idle')
    setError('')
    const t = setTimeout(() => firstField.current?.focus(), 50)
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      clearTimeout(t)
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, initialProduct, onClose])

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    const phone = form.phone.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '')
    if (!/^[6-9]\d{9}$/.test(phone)) {
      setError('Please enter a valid 10-digit Indian mobile number.')
      return
    }
    setStatus('sending')
    setError('')
    try {
      await submitLead({ name: form.name.trim(), phone, product: form.product, city: form.city.trim(), source: 'eligibility-popup' })
      setStatus('sent')
    } catch (err) {
      setStatus('error')
      setError(err.message)
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="elig-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            className="elig-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="elig-title"
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <button type="button" className="elig-close" onClick={onClose} aria-label="Close">
              <Icon name="close" size={20} />
            </button>

            {status === 'sent' ? (
              <div className="elig-success">
                <span className="elig-success-icon"><Icon name="check" size={26} /></span>
                <h2 id="elig-title">Thank you, {form.name.split(' ')[0] || 'there'}!</h2>
                <p>Our advisor will call you shortly on <strong>+91 {form.phone.replace(/\D/g, '').slice(-10)}</strong> with the best matching offers. No charges, no impact on your credit score.</p>
                <button type="button" className="button button-gold" onClick={onClose}>Done</button>
              </div>
            ) : (
              <>
                <div className="elig-head">
                  <span className="elig-badge">FREE · NO CREDIT SCORE IMPACT</span>
                  <h2 id="elig-title">Check your eligibility</h2>
                  <p>Share a few details and a Parker’s advisor will compare offers from our partner banks, NBFCs and insurers for you.</p>
                </div>
                <form className="elig-form" onSubmit={submit} noValidate>
                  <label>
                    <span>Full name</span>
                    <input ref={firstField} required autoComplete="name" value={form.name} onChange={set('name')} placeholder="Your full name" />
                  </label>
                  <label>
                    <span>Mobile number</span>
                    <input required type="tel" inputMode="numeric" autoComplete="tel" value={form.phone} onChange={set('phone')} placeholder="10-digit mobile number" />
                  </label>
                  <label>
                    <span>Looking for</span>
                    <select required value={form.product} onChange={set('product')}>
                      <option value="" disabled>Select a loan or insurance</option>
                      <optgroup label="Loans">
                        {loanProducts.map((p) => <option key={p.name}>{p.name}</option>)}
                      </optgroup>
                      <optgroup label="Insurance">
                        {coverProducts.map((p) => <option key={p.name}>{p.name}</option>)}
                      </optgroup>
                      <optgroup label="Partnership">
                        <option>Become a DSA Partner</option>
                      </optgroup>
                    </select>
                  </label>
                  <label>
                    <span>City</span>
                    <input autoComplete="address-level2" value={form.city} onChange={set('city')} placeholder="e.g. Indore" />
                  </label>
                  <label className="elig-consent">
                    <input type="checkbox" checked={form.consent} onChange={set('consent')} required />
                    <span>I agree to be contacted by Parker’s and its partners by call, SMS or WhatsApp about my enquiry, as per the <a href="/privacy-policy" target="_blank" rel="noreferrer">Privacy Policy</a>.</span>
                  </label>
                  {error && <p className="elig-error" role="alert">{error}</p>}
                  <button
                    type="submit"
                    className="button button-gold elig-submit"
                    disabled={status === 'sending' || !form.name.trim() || !form.product || !form.consent}
                  >
                    {status === 'sending' ? 'Sending…' : <>Check Free Eligibility <Icon name="arrow" size={16} /></>}
                  </button>
                </form>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// `file` is a name inside /partner-logos/ or a full path such as /insurance_logo/Niva.png
// (each PNG/JPG there also has a smaller .webp copy, used instead; saved products still name the .png)
const logoSrc = (file) => {
  const p = file.startsWith('/') ? file : `/partner-logos/${file}`
  return encodeURI(/^\/(partner-logos|insurance_logo)\//.test(p) ? p.replace(/\.(png|jpe?g)$/i, '.webp') : p)
}

// Insurance partners shown in the "Our Partners" Insurance tab
const allInsurerLogos = [
  ['HDFC Life', 'HDFC.png'],
  ['ICICI Prudential Life', 'ICICI.png'],
  ['ICICI Lombard', 'Lombard.png'],
  ['TATA AIG', 'tata.png'],
  ['Bajaj General Insurance', 'Bajaj.png'],
  ['Bajaj Life Insurance', 'Bajaj life.png'],
  ['Axis Max Life Insurance', 'MAX.png'],
  ['Aditya Birla Health Insurance', 'Aditya birlaa.png'],
  ['Niva Bupa Health Insurance', 'Niva.png'],
  ['Care Health Insurance', 'care health insurance.png'],
  ['Go Digit Insurance', 'Go Digit.png'],
  ['Universal Sompo', 'Sompo.png'],
  ['Liberty General Insurance', 'Liberty.png'],
  ['Livlong Insurance', 'Livlong.png'],
  ['Zuno General Insurance', 'Zuno.png'],
  ['Ageas Federal Life', 'Ageas.png'],
  ['Pramerica Life Insurance', 'pramerica.png'],
  ['Star Health Insurance', 'Star health.png'],
  ['ManipalCigna Health Insurance', 'ManipalCigna Health Insurance.png'],
  ['Shriram General Insurance', 'Shriram General Insurance.png'],
  ['IndusInd General Insurance', 'IndusInd Insurance.png'],
  ['United India Insurance', 'United inurance.png'],
].map(([name, file]) => ({ name, file: `/insurance_logo/${file}` }))

// "Our Partners" grid with Banks & NBFCs / Insurance tabs
function PartnerShowcase() {
  const [tab, setTab] = useState('banks')
  const list = tab === 'banks' ? allPartnerLogos : allInsurerLogos
  return (
    <section className="partner-showcase" aria-labelledby="partners-title">
      <div className="center-heading">
        <div className="eyebrow" style={{ justifyContent: 'center' }}>
          <span></span> OUR PARTNERS
        </div>
        <h2 id="partners-title">Our <em>Partners</em></h2>
        <p>Leading banks, NBFCs &amp; insurers for your financial freedom</p>
      </div>

      <div className="partner-tabs">
        <div className="showcase-switch" role="tablist" aria-label="Partner type">
          {[['banks', 'Banks & NBFCs'], ['insurance', 'Insurance']].map(([k, label]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>
              {tab === k && <motion.span layoutId="partner-pill" className="showcase-pill" transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }} />}
              <span className="showcase-switch-label">{label}</span>
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          className="policybazaar-grid"
          role="tabpanel"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.3 }}
        >
          {list.map((p) => (
            <div className={`partner-logo-card${tab === 'insurance' ? ' insurer-logo-card' : ''}`} key={p.file} title={p.name}>
              <PartnerLogo file={p.file} name={p.name} base={tab === 'insurance' ? 50 : 38} />
            </div>
          ))}
        </motion.div>
      </AnimatePresence>

      <p className="center-note">
        Partner products, credit criteria, interest rates, sum assured and approval terms are subject to respective bank, NBFC and insurance company policies.
      </p>
    </section>
  )
}

// Partner logo sized by its aspect ratio so wide and compact logos look equally big.
// `base` is the height (px) a typical 3.5:1 logo gets; wider logos get shorter, compact ones taller.
function PartnerLogo({ file, name, base = 40 }) {
  const [height, setHeight] = useState(base)
  const onLoad = (e) => {
    const { naturalWidth: w, naturalHeight: h } = e.currentTarget
    if (!w || !h) return
    const ratio = w / h
    setHeight(Math.round(Math.min(base * 1.45, Math.max(base * 0.55, base * Math.sqrt(3.5 / ratio)))))
  }
  return (
    <img
      className="partner-logo-img"
      src={logoSrc(file)}
      alt={name}
      loading="lazy"
      style={{ height }}
      onLoad={onLoad}
    />
  )
}

// Products saved in the admin before an insurer had a logo file store no logo: look it up by name
const insurerLogoByName = Object.fromEntries(Object.values(INSURERS).map((p) => [p.name, p.logo]))

// Bank logo for rate tables; shows an initials badge when no logo file is available
function BankLogo({ name, file: savedFile }) {
  const file = savedFile || insurerLogoByName[name]
  const [failed, setFailed] = useState(false)
  if (!file || failed) {
    const initials = name
      .replace(/[^A-Za-z&\s]/g, '')
      .split(/\s+/)
      .filter((w) => w && w !== 'of')
      .slice(0, 3)
      .map((w) => w[0].toUpperCase())
      .join('')
    return <span className="bank-mini-logo bank-mini-badge" aria-hidden="true">{initials}</span>
  }
  return <img className={`bank-mini-logo${file.startsWith('/insurance_logo/') ? ' insurer-mini-logo' : ''}`} src={logoSrc(file)} alt="" onError={() => setFailed(true)} />
}

// ---- Branch network (DSA page). Data comes from the admin portal (Branches). ----
const BRANCH_KIND_LABEL = { head_office: 'Head Office', channel: 'Channel Partner' }
const BRANCH_PAGE = 24

function useBranches() {
  const [state, setState] = useState({ loading: true, rows: [] })
  useEffect(() => {
    let alive = true
    apiGet('/api/branches')
      .then((rows) => alive && setState({ loading: false, rows: Array.isArray(rows) ? rows : [] }))
      .catch(() => alive && setState({ loading: false, rows: [] }))
    return () => { alive = false }
  }, [])
  return state
}

function BranchCard({ b }) {
  const emails = (b.email || '').split(/[\s,;/]+/).filter(Boolean)
  const mapQuery = encodeURIComponent([b.address, b.city, b.pincode].filter(Boolean).join(', '))
  return (
    <article className={`branch-card${b.kind === 'head_office' ? ' is-head-office' : ''}`}>
      <header>
        <b>{b.city}</b>
        {b.pincode && <span className="branch-pin">{b.pincode}</span>}
        {BRANCH_KIND_LABEL[b.kind] && <span className={`branch-kind branch-kind-${b.kind}`}>{BRANCH_KIND_LABEL[b.kind]}</span>}
      </header>
      {b.person && <p className="branch-line branch-person"><Icon name="user" size={15} /> <span>{b.person}</span></p>}
      {emails.map((e) => (
        <p className="branch-line" key={e}><Icon name="mail" size={15} /> <a href={`mailto:${e}`}>{e.split('@')[0]}<wbr />@{e.split('@')[1]}</a></p>
      ))}
      <p className="branch-line branch-address"><Icon name="pin" size={15} /> <span>{b.address}</span></p>
      <a className="branch-map" href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`} target="_blank" rel="noopener noreferrer">
        Get directions <Icon name="arrow" size={14} />
      </a>
    </article>
  )
}

function BranchNetwork({ loading, rows }) {
  const [region, setRegion] = useState('')
  const [q, setQ] = useState('')
  const [limit, setLimit] = useState(BRANCH_PAGE)
  const regions = useMemo(() => [...new Set(rows.map((b) => b.region))], [rows])
  const cities = useMemo(() => new Set(rows.map((b) => b.city.toLowerCase())).size, [rows])
  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return rows.filter((b) => (!region || b.region === region)
      && (!needle || [b.city, b.pincode, b.address, b.person, b.region].some((v) => v && v.toLowerCase().includes(needle))))
  }, [rows, region, q])
  useEffect(() => { setLimit(BRANCH_PAGE) }, [region, q])

  const visible = filtered.slice(0, limit)
  const groups = []
  for (const b of visible) {
    const last = groups[groups.length - 1]
    if (last && last.region === b.region) last.items.push(b)
    else groups.push({ region: b.region, items: [b] })
  }

  return (
    <section className="branch-network" id="branches" aria-labelledby="branches-title">
      <div className="center-heading">
        <div className="eyebrow" style={{ justifyContent: 'center' }}><span></span> OUR BRANCH NETWORK</div>
        <h2 id="branches-title">Find a Parker’s office <em>near you</em></h2>
        {!loading && <p>{rows.length} offices across {cities} cities in {regions.length} states &amp; regions. Walk in, or email the branch team directly.</p>}
      </div>

      <div className="branch-controls">
        <label className="branch-search">
          <Icon name="pin" size={16} />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search city, area or pincode" aria-label="Search branches" />
        </label>
        <select value={region} onChange={(e) => setRegion(e.target.value)} aria-label="Filter by state">
          <option value="">All states</option>
          {regions.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
      </div>

      {loading ? <p className="branch-empty">Loading branches…</p> : filtered.length === 0 ? (
        <p className="branch-empty">No branch matches “{q}”. Try another city or pincode, or call us and we’ll connect you to the nearest team.</p>
      ) : (
        <>
          {groups.map((g, gi) => (
            <div className="branch-group" key={`${g.region}-${gi}`}>
              <h3>{g.region} <span>{filtered.filter((b) => b.region === g.region).length}</span></h3>
              <div className="branch-grid">
                {g.items.map((b) => <BranchCard key={b.id} b={b} />)}
              </div>
            </div>
          ))}
          {filtered.length > limit && (
            <div className="branch-more">
              <button type="button" className="button button-outline" onClick={() => setLimit((n) => n + 48)}>
                Show more offices ({filtered.length - limit} more)
              </button>
            </div>
          )}
        </>
      )}
    </section>
  )
}

// ---------------------------------------------------------------------------
// DSA / channel partner page
// ---------------------------------------------------------------------------
const DSA_BENEFITS = [
  { icon: 'briefcase', title: 'Every product, one partner code', text: 'Offer home, personal, business and property loans, working capital and a full range of insurance from leading banks, NBFCs and insurers.' },
  { icon: 'percent', title: 'Transparent payouts', text: 'A clear payout structure agreed upfront, a statement for every disbursed case and transfers straight to your bank account.' },
  { icon: 'user', title: 'Dedicated relationship manager', text: 'A named manager at your nearest branch helps you pick the right lender, structure files and follow up until disbursal.' },
  { icon: 'clock', title: 'Case tracking & updates', text: 'Know where every customer’s application stands: login, sanction and disbursal, without chasing the bank yourself.' },
  { icon: 'award', title: 'Training that keeps you current', text: 'Product training, lender policy updates and sales support for you and your team, whether you are new or experienced.' },
  { icon: 'shield', title: 'Back-office & documentation', text: 'Our credit and operations teams pre-check files and coordinate document collection, so more of your cases get approved.' },
]
const DSA_WHO = [
  'Chartered accountants & tax consultants', 'Insurance advisors & POSPs', 'Real-estate brokers & builders', 'Ex-bankers & loan agents',
  'Car & two-wheeler dealers', 'Financial planners & wealth advisors', 'Shop owners & small businesses', 'Working professionals (part-time)',
]
const DSA_STEPS = [
  ['Apply online', 'Share a few details in the form below. Our partner team calls you to understand your network and goals.'],
  ['KYC & agreement', 'Submit your PAN, Aadhaar and bank details, then sign the partner agreement. No paperwork runs around.'],
  ['Onboarding & training', 'Receive your partner code, product training and the contact of your relationship manager.'],
  ['Refer & earn', 'Refer customers; we handle lender processing end to end and you earn on every disbursed case.'],
]
const DSA_DOCS = ['PAN card', 'Aadhaar card', 'Cancelled cheque or bank statement', 'Passport-size photograph', 'GST certificate (if registered)', 'Office or address proof']
const DSA_PROFESSIONS = ['CA / tax consultant', 'Insurance advisor / POSP', 'Real-estate broker / builder', 'Ex-banker / loan agent', 'Vehicle dealer', 'Financial planner', 'Business owner', 'Salaried professional', 'Other']

// ---------------------------------------------------------------------------
// All Products catalogue (/products)
// ---------------------------------------------------------------------------
const CATALOG_GROUPS = [
  { kind: 'loans', group: 'Property', icon: 'home', title: 'Property Loans', text: 'Buy, build or unlock the value of your property, or move your loan to a better offer.' },
  { kind: 'loans', group: 'Personal', icon: 'user', title: 'Personal & Vehicle Loans', text: 'Funds for life goals, higher education and your next car.' },
  { kind: 'loans', group: 'Business', icon: 'briefcase', title: 'Business Loans & Limits', text: 'Growth capital, equipment finance and OD / CC limits for smooth cash flow.' },
  { kind: 'insurance', group: 'Health & Accident', icon: 'heart', title: 'Health & Accident Insurance', text: 'Medical and accident cover for your family, your employees and your travels.' },
  { kind: 'insurance', group: 'Life', icon: 'shield', title: 'Life Insurance', text: 'Protect your family’s future, your loans and your long-term goals.' },
  { kind: 'insurance', group: 'Business & Assets', icon: 'award', title: 'Vehicle, Property & Business Insurance', text: 'Cover for vehicles, buildings, stock and everyday business risks.' },
]

function CatalogCard({ item, insurance, go }) {
  return (
    <article className="catalog-card">
      <div className="catalog-card-head">
        <span className={`catalog-icon${insurance ? ' is-insurance' : ''}`}><Icon name={item.icon} size={22} /></span>
        <span className="catalog-tag">{item.tag}</span>
      </div>
      <h3><a href={item.slug} onClick={go(item.slug)}>{item.name}</a></h3>
      <p>{item.desc}</p>
      <ul className="catalog-feats">
        {item.features.map((f) => <li key={f}><Icon name="check" size={13} /> {f}</li>)}
      </ul>
      <div className="catalog-actions">
        <a className="catalog-more" href={item.slug} onClick={go(item.slug)}>View details <Icon name="arrow" size={14} /></a>
        <a className="catalog-apply" href="#contact" data-product={item.name}>{insurance ? 'Get a quote' : 'Check eligibility'}</a>
      </div>
    </article>
  )
}

function ProductsCatalog({ go }) {
  const site = useSite()
  const { loanProducts, coverProducts } = useCatalog()
  const [tab, setTab] = useState('all')
  const groups = CATALOG_GROUPS
    .filter((g) => tab === 'all' || g.kind === tab)
    .map((g) => ({ ...g, items: (g.kind === 'loans' ? loanProducts : coverProducts).filter((p) => p.group === g.group) }))
    .filter((g) => g.items.length)
  const tabs = [['all', 'All products', loanProducts.length + coverProducts.length], ['loans', 'Loans', loanProducts.length], ['insurance', 'Insurance', coverProducts.length]]

  return (
    <>
      <div className="catalog-toolbar">
        <div className="catalog-toolbar-inner">
          <div className="showcase-switch catalog-tabs" role="tablist" aria-label="Product type">
            {tabs.map(([k, label, n]) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>
                {tab === k && <motion.span layoutId="catalog-pill" className="showcase-pill" transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }} />}
                <span className="showcase-switch-label">{label} <small>{n}</small></span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <section className="section-pad catalog">
        <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
              {groups.map((g) => (
                <div className="catalog-group" key={g.group + g.kind}>
                  <div className="catalog-group-head">
                    <span className="catalog-group-icon"><Icon name={g.icon} size={20} /></span>
                    <div>
                      <h2>{g.title} <span>{g.items.length}</span></h2>
                      <p>{g.text}</p>
                    </div>
                  </div>
                  <div className={`catalog-grid${g.items.length > 4 && g.items.length % 4 !== 0 ? ' cols-3' : ''}`}>
                    {g.items.map((item) => <CatalogCard key={item.slug} item={item} insurance={g.kind === 'insurance'} go={go} />)}
                  </div>
                </div>
              ))}
            </motion.div>
          </AnimatePresence>

        <div className="catalog-help">
          <div>
            <h2>Not sure which product fits?</h2>
            <p>Tell us your goal. A Parker’s advisor will compare {site.stats.partnerBanks}+ banks, NBFCs and {site.stats.insurancePartners}+ insurers for you, free of charge.</p>
          </div>
          <div className="catalog-help-actions">
            <a className="button button-gold" href="#contact">Talk to an advisor <Icon name="arrow" size={16} /></a>
            <a className="button button-outline-light" href="/emi-calculator" onClick={go('/emi-calculator')}>EMI calculator</a>
          </div>
        </div>
      </section>
    </>
  )
}

/** DSA partner application pop-up (same look as the eligibility pop-up). */
function DsaApplyModal({ open, onClose }) {
  const form = useLeadForm('dsa-page', { extra: { product: 'DSA Partnership' } })
  const firstField = useRef(null)
  const [name, setName] = useState('')
  useEffect(() => {
    if (!open) return
    const t = setTimeout(() => firstField.current?.focus(), 50)
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      clearTimeout(t)
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])
  const close = () => { onClose(); if (form.status === 'sent') { form.reset(); setName('') } }

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="elig-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(e) => e.target === e.currentTarget && close()}>
          <motion.div
            className="elig-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dsa-apply-title"
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <button type="button" className="elig-close" onClick={close} aria-label="Close"><Icon name="close" size={20} /></button>
            {form.status === 'sent' ? (
              <div className="elig-success">
                <span className="elig-success-icon"><Icon name="check" size={26} /></span>
                <h2 id="dsa-apply-title">Thank you, {name.split(' ')[0] || 'there'}!</h2>
                <p>Our partner team will call you shortly on business days to explain the programme and next steps.</p>
                <button type="button" className="button button-gold" onClick={close}>Done</button>
              </div>
            ) : (
              <>
                <div className="elig-head">
                  <span className="elig-badge">DSA PARTNER PROGRAMME</span>
                  <h2 id="dsa-apply-title">Become a DSA Partner</h2>
                  <p>Share a few details and our partner team will call you about payouts, products and onboarding.</p>
                </div>
                <form className="elig-form" onSubmit={form.onSubmit}>
                  <label><span>Full name</span><input ref={firstField} name="name" required autoComplete="name" placeholder="Your full name" onChange={(e) => setName(e.target.value)} /></label>
                  <label><span>Mobile number</span><input name="phone" required type="tel" inputMode="numeric" autoComplete="tel" placeholder="10-digit mobile number" /></label>
                  <div className="elig-row">
                    <label><span>City</span><input name="city" required autoComplete="address-level2" placeholder="e.g. Indore" /></label>
                    <label><span>Email (optional)</span><input name="email" type="email" autoComplete="email" placeholder="you@example.com" /></label>
                  </div>
                  <label><span>Your profession</span>
                    <select name="message" required defaultValue="">
                      <option value="" disabled>Select your profession</option>
                      {DSA_PROFESSIONS.map((p) => <option key={p} value={`Profession: ${p}`}>{p}</option>)}
                    </select>
                  </label>
                  <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hp-field" aria-hidden="true" />
                  <label className="elig-consent">
                    <input type="checkbox" required defaultChecked />
                    <span>I agree to be contacted by Parker’s about the partner programme, as per the <a href="/privacy-policy" target="_blank" rel="noreferrer">Privacy Policy</a>.</span>
                  </label>
                  {form.status === 'error' && <p className="elig-error" role="alert">{form.error}</p>}
                  <button type="submit" className="button button-gold elig-submit" disabled={form.sending}>
                    {form.sending ? 'Sending…' : <>Apply now <Icon name="arrow" size={16} /></>}
                  </button>
                </form>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function DsaPage({ go }) {
  const site = useSite()
  const { loanCategories, insuranceCategories } = useCatalog()
  const st = site.stats
  const { loading: branchesLoading, rows: branches } = useBranches()
  const [openFaq, setOpenFaq] = useState(0)
  const [applyOpen, setApplyOpen] = useState(false)
  // The banner button (rendered by InnerPage) opens the pop-up through this event
  useEffect(() => {
    const open = () => setApplyOpen(true)
    window.addEventListener('open-dsa-apply', open)
    return () => window.removeEventListener('open-dsa-apply', open)
  }, [])
  const cities = new Set(branches.map((b) => b.city.toLowerCase())).size

  const faqs = [
    ['Who can become a Parker’s DSA partner?', 'Anyone with a network of people who need loans or insurance: CAs, tax consultants, insurance advisors, property brokers, vehicle dealers, ex-bankers and small business owners. You need valid KYC documents and a bank account in your name.'],
    ['Do I need prior experience in loans or insurance?', 'No. We train you on products, eligibility and documentation, and your relationship manager helps you structure each case until it is disbursed.'],
    ['How are payouts calculated and paid?', 'Payouts are calculated on every disbursed case as per your partner agreement and credited to your registered bank account, with a case-wise statement.'],
    ['Can I offer insurance as well as loans?', 'Yes. You can refer customers for health, life, motor, commercial and other insurance. Where IRDAI rules require a POSP certification, our team guides you through it.'],
    ['How do I track my customers’ applications?', 'Your relationship manager and our partner support team share updates at each stage: login, sanction and disbursal.'],
    ['Where do I get support?', branches.length ? `From your nearest Parker’s office: we have ${branches.length} offices across ${cities} cities. Find yours in the branch directory above.` : 'From your nearest Parker’s office.'],
  ]

  return (
    <>
      <DsaApplyModal open={applyOpen} onClose={() => setApplyOpen(false)} />
      <section className="dsa-stats" aria-label="Network at a glance">
        <div><b>{st.partnerBanks}+</b><span>Partner banks &amp; NBFCs</span></div>
        <div><b>{st.insurancePartners}+</b><span>Insurance partners</span></div>
        <div><b>{st.dsaPartners}+</b><span>DSA &amp; channel partners</span></div>
        <div><b>{st.cities}+</b><span>Cities served</span></div>
      </section>

      <section className="section-pad">
        <div className="center-heading">
          <div className="eyebrow" style={{ justifyContent: 'center' }}><span></span> WHY PARTNER WITH US</div>
          <h2>Grow your income with <em>India’s trusted</em> loan network</h2>
          <p>Since {st.foundedYear}, Parker’s has helped thousands of partners turn their contacts into a steady business. You bring the customer; we bring the lenders, the process and the support.</p>
        </div>
        <div className="dsa-benefit-grid">
          {DSA_BENEFITS.map((b) => (
            <article key={b.title}>
              <span className="dsa-benefit-icon"><Icon name={b.icon} size={22} /></span>
              <b>{b.title}</b>
              <p>{b.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="dsa-who">
        <div className="section-pad">
          <div className="dsa-who-grid">
            <div>
              <div className="eyebrow eyebrow-light"><span></span> WHO CAN JOIN</div>
              <h2>Built for anyone with a <em>trusted network</em></h2>
              <p>No minimum business commitment to get started. If people already ask you for financial advice, you can earn by guiding them to the right loan or policy.</p>
            </div>
            <ul className="dsa-who-list">
              {DSA_WHO.map((w) => <li key={w}><Icon name="check" size={16} /> {w}</li>)}
            </ul>
          </div>
        </div>
      </section>

      <section className="section-pad">
        <div className="center-heading">
          <div className="eyebrow" style={{ justifyContent: 'center' }}><span></span> HOW IT WORKS</div>
          <h2>Start in <em>four simple steps</em></h2>
        </div>
        <ol className="dsa-steps">
          {DSA_STEPS.map(([t, d], i) => (
            <li key={t}>
              <span className="dsa-step-num">{String(i + 1).padStart(2, '0')}</span>
              <b>{t}</b>
              <p>{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="section-pad dsa-products">
        <div className="center-heading">
          <div className="eyebrow" style={{ justifyContent: 'center' }}><span></span> WHAT YOU CAN OFFER</div>
          <h2>{loanCategories.length + insuranceCategories.length}+ products for <em>every customer</em></h2>
        </div>
        <div className="dsa-product-cols">
          {[['Loans', loanCategories, 'briefcase'], ['Insurance', insuranceCategories, 'shield']].map(([label, list, icon]) => (
            <div className="dsa-product-col" key={label}>
              <h3><Icon name={icon} size={20} /> {label}</h3>
              <div className="dsa-product-chips">
                {list.map((c) => <a key={c.slug} href={c.slug} onClick={go(c.slug)}>{c.name}</a>)}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* No rows when there are no branches or the section is switched off in /admin → Branches */}
      {(branchesLoading || branches.length > 0) && (
        <section className="section-pad dsa-branches">
          <BranchNetwork loading={branchesLoading} rows={branches} />
        </section>
      )}

      <section className="section-pad">
        <div className="dsa-cta">
          <div className="dsa-cta-copy">
            <div className="eyebrow eyebrow-light"><span></span> BECOME A PARTNER</div>
            <h2>Ready to grow with <em>Parker’s?</em></h2>
            <p>Apply in under a minute. Our partner team will call you to explain the programme, payouts and next steps.</p>
            <div className="dsa-cta-docs">
              <span className="dsa-cta-docs-title">Keep ready:</span>
              {DSA_DOCS.map((d) => <span key={d}><Icon name="check" size={13} /> {d}</span>)}
            </div>
          </div>
          <div className="dsa-cta-actions">
            <button type="button" className="button button-gold" onClick={() => setApplyOpen(true)}>Become a Partner <Icon name="arrow" size={16} /></button>
            <a className="dsa-cta-call" href={telHref(site.phone)}><Icon name="phone" size={16} /> Or call {site.phone}</a>
          </div>
        </div>
      </section>

      <section className="faq-section">
        <div className="faq-container">
          <div className="center-heading" style={{ marginBottom: '32px' }}>
            <div className="eyebrow" style={{ justifyContent: 'center' }}><span></span> PARTNER FAQ</div>
            <h2>FAQ For <em>Partners</em></h2>
          </div>
          <div className="faq-list">
            {faqs.map(([q, a], i) => (
              <div className={`faq-item ${openFaq === i ? 'open' : ''}`} key={q}>
                <button className="faq-question" onClick={() => setOpenFaq(openFaq === i ? -1 : i)}>
                  <span>{q}</span>
                  <Icon name={openFaq === i ? 'close' : 'chevronDown'} size={18} />
                </button>
                {openFaq === i && <div className="faq-answer"><p>{a}</p></div>}
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}

// Testimonials come from the admin portal; the defaults show if the API is unavailable
function useTestimonials() {
  const [items, setItems] = useState(defaultTestimonials)
  useEffect(() => {
    let alive = true
    apiGet('/api/testimonials')
      .then((rows) => alive && Array.isArray(rows) && setItems(rows))
      .catch(() => { /* keep defaults */ })
    return () => { alive = false }
  }, [])
  return items
}

// High-performance smooth 60fps animated counter
function AnimatedCounter({ end, duration = 2, separator = false, prefix = '', suffix = '' }) {
  const [count, setCount] = useState(0)
  const { ref, inView } = useInView({ triggerOnce: true, threshold: 0.15 })

  useEffect(() => {
    if (!inView) return
    let startTimestamp = null
    let animationFrameId
    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp
      const progress = Math.min((timestamp - startTimestamp) / (duration * 1000), 1)
      const easeProgress = 1 - Math.pow(1 - progress, 3) // ease-out cubic
      setCount(Math.floor(easeProgress * end))
      if (progress < 1) {
        animationFrameId = window.requestAnimationFrame(step)
      } else {
        setCount(end)
      }
    }
    animationFrameId = window.requestAnimationFrame(step)
    return () => {
      if (animationFrameId) window.cancelAnimationFrame(animationFrameId)
    }
  }, [inView, end, duration])

  const formatted = separator ? new Intl.NumberFormat('en-IN').format(count) : count
  return <span ref={ref}>{prefix}{formatted}{suffix}</span>
}

// Light / dark theme switch. The site always opens in light mode (see index.html); this toggles for the current visit.

// Language menu (top bar on desktop, header on mobile); hidden from /admin → Website settings
function LanguagePicker({ className = '' }) {
  const lang = useSiteLanguage() // shared, so the desktop and mobile menus stay in step
  const [busy, setBusy] = useState(false)
  const change = async (e) => {
    setBusy(true)
    try {
      await applyLanguage(e.target.value)
    } catch {
      applyLanguage('en')
      window.alert('Translation is not available right now. Please try again later.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <label className={`lang-picker notranslate ${className}`} translate="no" title="Choose language">
      <Icon name="globe" size={15} />
      <select value={lang} onChange={change} disabled={busy} aria-label="Choose language">
        {LANGUAGES.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
      </select>
    </label>
  )
}

function ThemeToggle() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'light')
  const isDark = theme === 'dark'

  const toggle = (e) => {
    const next = isDark ? 'light' : 'dark'
    const apply = () => {
      document.documentElement.dataset.theme = next
      flushSync(() => setTheme(next))
    }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!document.startViewTransition || reduce) return apply()

    // Circular reveal growing from the button
    const x = e.clientX
    const y = e.clientY
    const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
    document.startViewTransition(apply).ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 650, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' },
      )
    })
  }

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggle}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Light mode' : 'Dark mode'}
    >
      <Icon name={isDark ? 'moon' : 'sun'} size={18} />
    </button>
  )
}

// Animated Trust Strip Component
function TrustStrip() {
  const st = useSite().stats
  return (
    <section className="trust-strip">
      <div className="trust-stat-box">
        <div className="trust-stat-number">
          <AnimatedCounter end={st.years} duration={2} />
          <span>+</span>
        </div>
        <small>Years of Legacy (Since {st.foundedYear})</small>
      </div>

      <div className="trust-stat-box">
        <div className="trust-stat-number">
          <AnimatedCounter end={st.insurancePartners} duration={2.2} />
          <span>+</span>
        </div>
        <small>Insurance Partners</small>
      </div>

      <div className="trust-stat-box">
        <div className="trust-stat-number">
          <AnimatedCounter end={st.cities} duration={2} />
          <span>+</span>
        </div>
        <small>Cities Network Pan India</small>
      </div>

      <div className="trust-stat-box">
        <div className="trust-stat-number">
          <AnimatedCounter end={st.partnerBanks} duration={2} />
          <span>+</span>
        </div>
        <small>Partner Banks &amp; NBFCs</small>
      </div>

      <div className="trust-message">
        <div className="trust-avatars">
          <i>P</i>
          <i>★</i>
          <i>✓</i>
        </div>
        <p>
          Rated <b>{st.rating} / 5.0</b> across India<br />
          <b>100% Free Advisory</b> for Borrowers
        </p>
      </div>
    </section>
  )
}

// Why Choose Parker's Section
function WhyChooseSection() {
  const st = useSite().stats
  const features = [
    {
      icon: 'briefcase',
      title: `${st.partnerBanks}+ Banks & NBFCs`,
      desc: 'One conversation gives you access to India’s top private, PSU banks and premier NBFCs with comparison.'
    },
    {
      icon: 'percent',
      title: 'Lowest Negotiated Rates',
      desc: 'Our high volume allows us to negotiate special interest rates for you.'
    },
    {
      icon: 'clock',
      title: '48-Hour In-Principle Sanction',
      desc: 'Dedicated loan managers fast-track your file directly with bank credit committees for rapid disbursement.'
    },
    {
      icon: 'award',
      title: '100% Free Advisory',
      desc: 'We never charge a single rupee to borrowers. Our consulting, comparison and processing support is totally free.'
    }
  ]

  return (
    <section className="why-section">
      <div className="section-pad" style={{ paddingBottom: 0 }}>
        <div className="section-heading">
          <div>
            <div className="eyebrow"><span></span> THE PARKER’S ADVANTAGE</div>
            <h2>Why Parker’s? <em></em></h2>
          </div>
          <p>
            Visiting one bank gives you only their rigid product. At Parker’s, we bring all top lenders together so you always win.
          </p>
        </div>
      </div>
      <div className="why-grid">
        {features.map((feat) => (
          <div className="why-card" key={feat.title}>
            <div className="why-icon">
              <Icon name={feat.icon} size={24} />
            </div>
            <h3>{feat.title}</h3>
            <p>{feat.desc}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

// Continuous Bank Partners Marquee
function PartnerMarquee() {
  const st = useSite().stats
  return (
    <section className="partner-marquee-section">
      <div className="partner-marquee-title">
        Official Lending &amp; Distribution Partners with <span>{st.partnerBanks}+ Top Institutions</span>
      </div>
      <div className="partner-marquee">
        <div className="partner-marquee-track">
          {[...allPartnerLogos, ...allPartnerLogos].map((partner, idx) => (
            <div className="marquee-logo-card" key={`${partner.name}-${idx}`}>
              <PartnerLogo file={partner.file} name={partner.name} base={30} />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// Testimonials Swiper Carousel
function TestimonialsSection() {
  const testimonials = useTestimonials()
  if (!testimonials.length) return null
  return (
    <section className="testimonials-section" id="testimonials">
      <div className="testimonials-container">
        <div className="testimonials-heading">
          <div className="eyebrow eyebrow-light" style={{ justifyContent: 'center' }}>
            <span></span> TRUSTED BY THOUSANDS
          </div>
          <h2>Real Stories. Real <em>Sanctions.</em></h2>
          <p>Read what our borrowers, business owners, and channel partners across India say about working with Parker’s.</p>
        </div>

        <Suspense fallback={<div className="testimonials-loading" />}>
          <TestimonialSlider
            items={testimonials}
            renderCard={(item) => (
              <div className="testimonial-card">
                <div className="testimonial-stars">
                  {[...Array(Math.min(5, Math.max(1, Number(item.stars) || 5)))].map((_, s) => (
                    <Icon key={s} name="star" size={16} />
                  ))}
                </div>
                <p className="testimonial-quote">“{item.quote}”</p>
                <div className="testimonial-author">
                  {item.photo
                    ? <img className="testimonial-avatar testimonial-photo" src={item.photo} alt="" loading="lazy" />
                    : <div className="testimonial-avatar">{item.name.charAt(0)}</div>}
                  <div className="testimonial-info">
                    <strong>{item.name}</strong>
                    {(item.role || item.city) && <small>{[item.role, item.city].filter(Boolean).join(' · ')}</small>}
                  </div>
                  {item.product && <span className="testimonial-loan-badge">{item.product}</span>}
                </div>
              </div>
            )}
          />
        </Suspense>
      </div>
    </section>
  )
}

// Product Card for Grids
function ProductCard({ item, index, insurance = false, go }) {
  const targetSlug = item.slug || (insurance ? `/health-insurance` : `/home-loan`)
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.35, delay: index * 0.04 }}
      className="product-card"
    >
      <div className="product-card-top">
        <span className={`product-icon icon-${index % 3}`}>
          <Icon name={item.icon} size={22} />
        </span>
        <div>
          <span className="product-type">{insurance ? 'PROTECTION' : 'LOAN SOLUTION'}</span>
          <div style={{ display: 'flex', gap: '6px', marginTop: '2px' }}>
            <span className="product-feat-tag"><span>★</span> {item.tag}</span>
          </div>
        </div>
        <span className="card-arrow" onClick={go ? go(targetSlug) : undefined} style={{ cursor: 'pointer' }}>
          <Icon name="arrow" size={16} />
        </span>
      </div>

      <div className="product-copy">
        <strong>
          <a href={targetSlug} onClick={go ? go(targetSlug) : undefined} style={{ color: 'inherit', textDecoration: 'none' }}>
            {item.name}
          </a>
        </strong>
        <small>{item.desc}</small>
      </div>

      <div className="product-features-row">
        {item.features.map((f) => (
          <span className="product-feat-tag" key={f}>
            <Icon name="check" size={12} /> <strong>{f}</strong>
          </span>
        ))}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '12px', gap: '8px' }}>
        <a href={targetSlug} onClick={go ? go(targetSlug) : undefined} className="product-action" style={{ margin: 0 }}>
          View Details <Icon name="arrow" size={14} />
        </a>
        <a href="#contact" style={{ fontSize: '12px', fontWeight: 600, color: 'var(--muted)', textDecoration: 'none' }}>
          Quick Apply →
        </a>
      </div>
    </motion.div>
  )
}

// Loans / Insurance switcher with category filter chips
function ProductShowcase({ go }) {
  const { loanProducts, coverProducts } = useCatalog()
  const [tab, setTab] = useState('loan')
  const [group, setGroup] = useState('All')
  const list = tab === 'loan' ? loanProducts : coverProducts
  const groups = [...new Set(list.map((p) => p.group))]
  const shown = group === 'All' ? list : list.filter((p) => p.group === group)

  const switchTab = (k) => {
    setTab(k)
    setGroup('All')
  }

  return (
    <div className="product-showcase">
      <div className="showcase-controls">
        <div className="showcase-switch" role="tablist" aria-label="Product type">
          {[['loan', 'Loans'], ['insurance', 'Insurance']].map(([k, label]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={tab === k}
              className={tab === k ? 'active' : ''}
              onClick={() => switchTab(k)}
            >
              {tab === k && <motion.span layoutId="showcase-pill" className="showcase-pill" transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }} />}
              <span className="showcase-switch-label">{label}</span>
            </button>
          ))}
        </div>
        <div className="showcase-chips">
          {['All', ...groups].map((g) => (
            <button key={g} type="button" className={group === g ? 'active' : ''} onClick={() => setGroup(g)}>
              {g}
            </button>
          ))}
        </div>
      </div>

      <div className="product-grid" key={`${tab}-${group}`}>
        {shown.map((item, i) => (
          <ProductCard key={item.name} item={item} index={i} insurance={tab === 'insurance'} go={go} />
        ))}
      </div>
    </div>
  )
}

// 4-Step Loan Journey (animated timeline infographic)
const journeySteps = [
  { icon: 'check', title: 'Instant Eligibility', caption: 'Share your loan requirement and income profile. We check lender criteria across our partner banks.', time: '2 minutes' },
  { icon: 'percent', title: 'Compare & Select', caption: 'Review top offers side-by-side with lowest interest rates, charges and tenure terms.', time: 'Same day' },
  { icon: 'briefcase', title: 'Doorstep Document Pickup', caption: 'Our loan specialist collects documents from your home or office and handles processing.', time: 'Within 24 hrs' },
  { icon: 'award', title: 'Direct Bank Sanction', caption: 'Lender issues sanction letter and disburses funds directly to your bank account.', time: '48–72 hrs' },
]

const journeyHighlights = [
  { value: '250+', label: 'Lenders compared' },
  { value: 'Free', label: 'Advisory for borrowers' },
  { value: '1', label: 'Dedicated loan manager' },
]

const journeyEase = [0.22, 1, 0.36, 1]
const RING = 2 * Math.PI * 26 // circumference of the r=26 ring around each node
const LAST = journeySteps.length - 1

// Confetti pieces fired from the final node (fixed angles/distances so every replay looks the same)
const confetti = Array.from({ length: 18 }, (_, i) => {
  const angle = (i / 18) * Math.PI * 2 + (i % 2 ? 0.2 : -0.1)
  const dist = 46 + (i % 4) * 14
  return {
    x: Math.cos(angle) * dist,
    y: Math.sin(angle) * dist,
    rotate: (i % 2 ? 1 : -1) * (120 + i * 25),
    color: ['#D4AF37', '#2F6FED', '#E2BF65', '#1764D2', '#C8A65A', '#6FA3FF'][i % 6],
    round: i % 3 === 0,
  }
})

function JourneyNode({ step, index, progress, reached, done, inView }) {
  const isActive = index < reached
  const isFinal = index === LAST
  const celebrate = isFinal && done
  // This node's connector fills while overall progress moves from this point to the next one
  const seg = useTransform(progress, [index / LAST, (index + 1) / LAST], [0, 1])
  const runnerOpacity = useTransform(seg, [0, 0.03, 0.97, 1], [0, 1, 1, 0])

  return (
    <motion.div
      className={`journey-node${isActive ? ' is-active' : ''}${celebrate ? ' is-done' : ''}`}
      role="listitem"
      initial={{ opacity: 0, y: 20 }}
      animate={inView ? { opacity: 1, y: 0 } : undefined}
      transition={{ duration: 0.5, ease: journeyEase, delay: index * 0.12 }}
    >
      {!isFinal && (
        <motion.div className="journey-seg" aria-hidden="true" style={{ "--s": seg }}>
          <span className="journey-seg-fill" />
          <motion.span className="journey-runner" style={{ opacity: runnerOpacity }} />
        </motion.div>
      )}

      <motion.div
        className="journey-badge"
        animate={isActive ? { scale: [1, 1.15, 1] } : { scale: 1 }}
        transition={{ duration: 0.45, ease: journeyEase }}
      >
        <svg className="journey-ring" viewBox="0 0 60 60" aria-hidden="true">
          <circle cx="30" cy="30" r="26" className="journey-ring-bg" />
          <motion.circle
            cx="30"
            cy="30"
            r="26"
            className="journey-ring-fg"
            strokeDasharray={RING}
            initial={{ strokeDashoffset: RING }}
            animate={{ strokeDashoffset: isActive ? 0 : RING }}
            transition={{ duration: 0.6, ease: journeyEase }}
          />
        </svg>
        <span className="journey-badge-icon">
          <Icon name={step.icon} size={20} />
        </span>
        <span className="journey-badge-num">0{index + 1}</span>

        {celebrate && (
          <span className="journey-confetti" aria-hidden="true">
            {confetti.map((c, i) => (
              <motion.i
                key={i}
                style={{ background: c.color, borderRadius: c.round ? '50%' : '2px' }}
                initial={{ x: 0, y: 0, opacity: 1, scale: 0.4, rotate: 0 }}
                animate={{ x: c.x, y: c.y, opacity: 0, scale: 1, rotate: c.rotate }}
                transition={{ duration: 1.3, ease: 'easeOut', delay: (i % 3) * 0.05 }}
              />
            ))}
          </span>
        )}
      </motion.div>

      <div className="journey-card">
        <div className="journey-card-head">
          <span className="journey-number">STEP 0{index + 1}</span>
          <span className="journey-pct">{Math.round(((index + 1) / journeySteps.length) * 100)}% done</span>
        </div>
        <b>{step.title}</b>
        <small>{step.caption}</small>
        {celebrate ? (
          <motion.span
            className="journey-time journey-time-done"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 400, damping: 15 }}
          >
            <Icon name="check" size={13} /> Disbursed
          </motion.span>
        ) : (
          <span className="journey-time"><Icon name="clock" size={13} /> {step.time}</span>
        )}
      </div>
    </motion.div>
  )
}

function ProductFlow() {
  const st = useSite().stats
  const { ref, inView } = useInView({ triggerOnce: true, threshold: 0.3 })
  const progress = useMotionValue(0)
  const [reached, setReached] = useState(0) // how many steps are lit
  const [done, setDone] = useState(false)
  const [run, setRun] = useState(0) // bump to replay

  useEffect(() => {
    if (!inView) return
    progress.set(0)
    setDone(false)
    setReached(1)

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      progress.set(1)
      setReached(journeySteps.length)
      setDone(true)
      return
    }

    // Fill each segment, pausing briefly as the line reaches every step
    const p = (n) => n / LAST
    const controls = animate(progress, [0, 0, p(1), p(1), p(2), p(2), 1], {
      duration: 5.2,
      times: [0, 0.1, 0.32, 0.42, 0.64, 0.74, 0.96],
      ease: 'easeInOut',
      onUpdate: (v) => setReached(Math.min(journeySteps.length, 1 + Math.floor(v * LAST + 0.001))),
      onComplete: () => setDone(true),
    })
    return () => controls.stop()
  }, [inView, run, progress])

  const current = journeySteps[Math.max(0, reached - 1)]

  return (
    <motion.section
      className="product-journey"
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.5 }}
      aria-label="Four steps in the loan application journey"
    >
      <div className="journey-topline">
        <div>
          <div className="journey-heading">
            <span></span> HASSLE-FREE PROCESS
          </div>
          <h3>From First Consultation to <em>Direct Sanction</em></h3>
        </div>
        <p>Clear guidance, zero running around, with dedicated support at every single stage.</p>
      </div>

      <div className="journey-timeline" ref={ref} role="list">
        {journeySteps.map((step, i) => (
          <JourneyNode key={step.title} step={step} index={i} progress={progress} reached={reached} done={done} inView={inView} />
        ))}
      </div>

      {/* Live status: in-progress bar, then the disbursement celebration */}
      <div className="journey-status" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          {done ? (
            <motion.div
              key="done"
              className="journey-status-inner is-done"
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.45, ease: journeyEase }}
            >
              <span className="journey-status-check">
                <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                  <motion.path
                    d="m5 12 4.5 4.5L19 7"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.5, delay: 0.15 }}
                  />
                </svg>
              </span>
              <p>
                <strong>Loan successfully disbursed!</strong>
                <small>Funds credited directly to your bank account.</small>
              </p>
              <button type="button" className="journey-replay" onClick={() => setRun((r) => r + 1)}>
                ↻ Replay
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="progress"
              className="journey-status-inner"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              <span className="journey-status-pulse" aria-hidden="true" />
              <p>
                <small>Step {Math.max(1, reached)} of {journeySteps.length}</small>
                <strong>{current.title}…</strong>
              </p>
              <div className="journey-status-bar" aria-hidden="true">
                <motion.span style={{ scaleX: progress }} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="journey-summary">
        <div className="journey-summary-main">
          <span className="journey-summary-icon"><Icon name="clock" size={20} /></span>
          <p>
            <small>Application to sanction</small>
            <strong>As fast as 48–72 hours</strong>
          </p>
        </div>
        <div className="journey-summary-stats">
          {journeyHighlights.map((h) => (h.label === 'Lenders compared' ? { ...h, value: `${st.partnerBanks}+` } : h)).map((h) => (
            <div key={h.label}>
              <strong>{h.value}</strong>
              <small>{h.label}</small>
            </div>
          ))}
        </div>
      </div>

      <div className="journey-foot">
        <span><Icon name="check" size={16} /> Partner-led decisions</span>
        <span>Timelines are indicative. Eligibility, rates, approval and disbursement are subject to partner banks’ credit policy.</span>
      </div>
    </motion.section>
  )
}

function PresenceMap() {
  const { stats: st, address, zonalOffices } = useSite()
  const offices = [
    { title: 'Corporate office, Indore', address },
    ...zonalOffices.map((o) => ({ title: `Zonal office, ${o.city}`, address: o.address })),
  ]
  const stats = [
    { end: st.cities, suffix: '+', label: 'Cities' },
    { end: st.states, suffix: '+', label: 'States' },
    { end: st.branches, suffix: '+', label: 'Branch offices' },
    { end: st.partnerBanks, suffix: '+', label: 'Partner banks' },
  ]

  return (
    <motion.section
      className="presence-map-wrap"
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.55 }}
      aria-labelledby="presence-heading"
    >
      <div className="presence-map-copy">
        <div className="eyebrow"><span></span> OUR PRESENCE</div>
        <h2 id="presence-heading">Headquartered in Indore. <em>Growing across India.</em></h2>
        <p>From our corporate office in Indore, our teams serve customers and business partners in {st.cities}+ cities across {st.states}+ states, and we’re on a mission to reach every state in India.</p>
        <div className="presence-stats">
          {stats.map((s) => (
            <div className="presence-stat" key={s.label}>
              <strong><AnimatedCounter end={s.end} prefix={s.prefix} suffix={s.suffix} separator={s.separator} /></strong>
              <small>{s.label}</small>
            </div>
          ))}
        </div>
        <div className="presence-offices">
          {offices.map((o) => (
            <div className="presence-office" key={o.title}>
              <span className="presence-office-icon"><Icon name="pin" size={22} /></span>
              <p><strong>{o.title}</strong>{o.address}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="india-map-card">
        <Suspense fallback={<div className="india-map-loading" />}>
          <IndiaMapCard />
        </Suspense>
      </div>
    </motion.section>
  )
}

// EMI Calculator
const emiTypes = [
  { name: 'Personal Loan', icon: 'user', min: 25000, max: 10000000, amount: 2500000, years: 5, rate: 10.5 },
  { name: 'Home Loan', icon: 'home', min: 500000, max: 50000000, amount: 5000000, years: 20, rate: 8.5 },
  { name: 'Business Loan', icon: 'briefcase', min: 100000, max: 20000000, amount: 2500000, years: 5, rate: 12 },
  { name: 'Loan Against Property', icon: 'home', min: 500000, max: 30000000, amount: 4000000, years: 10, rate: 9.5 },
  { name: 'Car Loan', icon: 'car', min: 100000, max: 10000000, amount: 1200000, years: 5, rate: 8.75 },
  { name: 'Education Loan', icon: 'user', min: 50000, max: 15000000, amount: 1500000, years: 7, rate: 9.5 },
]

const formatINR = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Math.round(value))

function EmiCalculator() {
  const [typeIndex, setTypeIndex] = useState(0)
  const [amount, setAmount] = useState(emiTypes[0].amount)
  const [years, setYears] = useState(emiTypes[0].years)
  const [rate, setRate] = useState(emiTypes[0].rate)
  const active = emiTypes[typeIndex]
  const months = years * 12, monthlyRate = rate / 1200
  const emi = monthlyRate === 0 ? amount / months : amount * monthlyRate * (1 + monthlyRate) ** months / ((1 + monthlyRate) ** months - 1)
  const total = emi * months, interest = total - amount, principalShare = Math.round(amount / total * 100)

  const changeType = (index) => {
    const next = emiTypes[index]
    setTypeIndex(index)
    setAmount(next.amount)
    setYears(next.years)
    setRate(next.rate)
  }

  const range = (label, value, min, max, step, onChange) => (
    <label className="emi-control">
      <span className="emi-label-row">
        <b>{label}</b>
        <span className="emi-value">
          {label === 'Loan Amount' && <span>₹</span>}
          <input
            aria-label={label}
            type="number"
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={e => onChange(Math.min(max, Math.max(min, Number(e.target.value))))}
          />
          {label === 'Loan Tenure' ? 'years' : label === 'Interest Rate' ? '% p.a.' : ''}
        </span>
      </span>
      <input
        className="emi-range"
        aria-label={`${label} slider`}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
      />
      <span className="emi-limits">
        <small>{label === 'Loan Amount' ? formatINR(min) : label === 'Loan Tenure' ? '1 year' : `${min}% p.a.`}</small>
        <small>{label === 'Loan Amount' ? formatINR(max) : label === 'Loan Tenure' ? '30 years' : `${max}% p.a.`}</small>
      </span>
    </label>
  )

  return (
    <motion.section className="emi-section" initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.45 }}>
      <div className="emi-container">
        <div className="section-heading">
          <div>
            <div className="eyebrow"><span></span> PLAN YOUR FINANCES WITH PRECISION</div>
            <h2>Interactive <em>EMI Calculator</em></h2>
          </div>
          <p>Estimate your monthly loan repayments, interest component, and total payable amount instantly.</p>
        </div>

        <div className="emi-tabs">
          {emiTypes.map((item, i) => (
            <button key={item.name} className={i === typeIndex ? 'selected' : ''} onClick={() => changeType(i)}>
              <Icon name={item.icon} size={17} />
              {item.name}
            </button>
          ))}
        </div>

        <div className="emi-layout">
          <div className="emi-controls">
            {range('Loan Amount', amount, active.min, active.max, 25000, setAmount)}
            {range('Loan Tenure', years, 1, 30, 1, setYears)}
            {range('Interest Rate', rate, 5, 24, 0.05, setRate)}
          </div>

          <div className="emi-result">
            <div className="emi-summary">
              <span>Your Estimated Monthly EMI</span>
              <strong>{formatINR(emi)}</strong>
            </div>

            <div className="emi-breakdown">
              <div className="emi-donut" style={{ '--principal': `${principalShare}%` }}>
                <div>
                  <b>{principalShare}%</b>
                  <small>Principal</small>
                </div>
              </div>
              <dl>
                <div>
                  <dt>Principal Loan Amount</dt>
                  <dd>{formatINR(amount)}</dd>
                </div>
                <div>
                  <dt>Total Interest Payable</dt>
                  <dd>{formatINR(interest)}</dd>
                </div>
                <div>
                  <dt>Total Amount Payable</dt>
                  <dd>{formatINR(total)}</dd>
                </div>
              </dl>
            </div>

            <div className="emi-actions">
              <a className="button button-gold" href="#contact">Apply for this EMI <Icon name="arrow" size={16} /></a>
              <a className="button button-outline" href="#contact">Talk to Expert</a>
            </div>
            <small className="emi-disclaimer">Estimate for illustration purposes. Final EMI &amp; rate depend on bank evaluation.</small>
          </div>
        </div>
      </div>
    </motion.section>
  )
}

// Useful Resources & Social Media Section (Axis Max Life Style)
// Thumbnail video id for a resource card: from the API (admin-chosen style) or, for the built-in fallback cards, any card with a video
const resourceThumb = (item) => ('thumb' in item ? item.thumb : item.style === THUMBNAIL_STYLE || item.videoId ? cardVideoId(item) : null)

// Tabs of the "Useful Resources & Social Media" section (each can be hidden from /admin → Social & Resources)
const RESOURCE_TABS = [
  { id: 'video', label: 'Videos & Explanations', icon: 'youtube' },
  { id: 'posts', label: 'Social Posts & Reels', icon: 'instagram' },
  { id: 'articles', label: 'Articles & Insights', icon: 'briefcase' },
  { id: 'calculators', label: 'Financial Calculators', icon: 'percent' },
  { id: 'gallery', label: 'Photo Gallery', icon: 'award' },
]

function UsefulResourcesSection({ go }) {
  const site = useSite()
  const visibleTabs = RESOURCE_TABS.filter((t) => site.resourceTabs?.[t.id] !== false)
  const [chosenTab, setActiveTab] = useState(null)
  // Fall back to the first visible tab if the chosen one is hidden (or nothing chosen yet)
  const activeTab = visibleTabs.some((t) => t.id === chosenTab) ? chosenTab : visibleTabs[0]?.id
  const [selectedVideo, setSelectedVideo] = useState(null)
  const [copiedIndex, setCopiedIndex] = useState(null)
  const trackRef = useRef(null)

  // Managed from /admin → Social & Resources; built-in defaults show if the API is unreachable
  const [resourcesData, setResourcesData] = useState(defaultResources)
  useEffect(() => {
    let alive = true
    apiGet('/api/resources')
      .then((data) => {
        if (alive && data && Object.values(data).some((list) => list.length)) setResourcesData(data)
      })
      .catch(() => { /* keep defaults */ })
    return () => { alive = false }
  }, [])

  const items = resourcesData[activeTab] || resourcesData.video

  const scroll = (direction) => {
    trackRef.current?.scrollBy({ left: direction * 280, behavior: 'smooth' })
  }

  const handleShare = (item, idx) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.origin + (item.url || ''))
      setCopiedIndex(idx)
      setTimeout(() => setCopiedIndex(null), 2000)
    }
  }

  return (
    !activeTab ? null : <section className="resources-section" aria-labelledby="resources-heading">
      <div className="resources-top-row">
        <div className="resources-heading">
          <div className="eyebrow"><span></span> USEFUL RESOURCES &amp; SOCIAL MEDIA</div>
          <h2 id="resources-heading">Clarity for today.<br /><em>Confidence for tomorrow.</em></h2>
        </div>

        <div className="resources-nav-group">
          <p>Practical video guides, social media insights, and financial calculators from Parker’s research desk.</p>
          <div className="resources-nav-arrows">
            <button aria-label="Previous resources" onClick={() => scroll(-1)}>‹</button>
            <button aria-label="Next resources" onClick={() => scroll(1)}>›</button>
          </div>
        </div>
      </div>

      {/* Axis Max Life Style Category Tabs */}
      {visibleTabs.length > 1 && (
        <div className="resources-tabs-bar" role="tablist">
          {visibleTabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={activeTab === t.id}
              className={`resources-tab-btn ${activeTab === t.id ? 'active' : ''}`}
              onClick={() => setActiveTab(t.id)}
            >
              <Icon name={t.icon} size={16} /> {t.label}
            </button>
          ))}
        </div>
      )}

      {activeTab === 'gallery' ? (
        <GalleryPreview go={go} />
      ) : (
      <>

      {/* Official YouTube Channel Callout Banner */}
      <div className="resources-channel-banner">
        <div className="channel-banner-left">
          <div className="youtube-badge-icon">
            <Icon name="youtube" size={24} />
          </div>
          <div>
            <strong>Official YouTube Channel: Info Parkersconsultings (@ParkersConsulting)</strong>
            <span>Watch financial webinars, borrower testimonials, rate alerts &amp; MD Pankaj Shukla’s leadership insights.</span>
          </div>
        </div>
        <a
          href="https://www.youtube.com/@ParkersConsulting"
          target="_blank"
          rel="noopener noreferrer"
          className="button button-gold"
          style={{ padding: '8px 18px', fontSize: '13px' }}
        >
          Visit YouTube Channel <Icon name="arrow" size={14} />
        </a>
      </div>

      {/* Axis Max Style Vertical Resource Cards Track */}
      <div className="resources-track" ref={trackRef}>
        {items.map((item, idx) => (
          <article className="axis-card" key={`${item.title}-${idx}`}>
            <div
              className={`axis-card-visual${resourceThumb(item) ? ' has-thumb' : ''}`}
              style={resourceThumb(item) ? { background: item.bg, '--thumb': `url(${youtubeThumb(resourceThumb(item)).lo})` } : { background: item.bg }}
            >
              {resourceThumb(item) && (
                <img
                  className="axis-card-thumb"
                  src={youtubeThumb(resourceThumb(item)).hi}
                  alt=""
                  loading="lazy"
                  onLoad={(e) => {
                    // YouTube serves a 120px grey placeholder when a video has no high-res thumbnail
                    if (e.currentTarget.naturalWidth < 200 && !e.currentTarget.dataset.fallback) {
                      e.currentTarget.dataset.fallback = '1'
                      e.currentTarget.src = youtubeThumb(resourceThumb(item)).lo
                    }
                  }}
                  onError={(e) => {
                    if (!e.currentTarget.dataset.fallback) {
                      e.currentTarget.dataset.fallback = '1'
                      e.currentTarget.src = youtubeThumb(resourceThumb(item)).lo
                    }
                  }}
                />
              )}
              <div className="axis-card-top">
                <span className="axis-tag">{item.tag}</span>
                <button
                  className="axis-share-btn"
                  title="Share this resource"
                  onClick={() => handleShare(item, idx)}
                >
                  {copiedIndex === idx ? <Icon name="check" size={15} /> : <Icon name="arrow" size={15} />}
                </button>
              </div>

              <div className="axis-card-center-action">
                <button
                  className="axis-play-btn"
                  onClick={() => {
                    if (item.videoId) {
                      setSelectedVideo(item)
                    } else if (item.url) {
                      if (item.url.startsWith('#')) {
                        document.querySelector(item.url)?.scrollIntoView({ behavior: 'smooth' })
                      } else {
                        window.open(item.url, '_blank')
                      }
                    }
                  }}
                >
                  ► {item.btnText}
                </button>
              </div>
            </div>

            <div className="axis-card-info">
              <h3>{item.title}</h3>
              <p style={{ fontSize: '12px', color: 'var(--muted)', margin: 0, lineHeight: 1.5 }}>{item.desc}</p>
              {(item.meta || item.views) && (
                <div className="axis-card-meta">
                  {item.meta && <span><Icon name="clock" size={13} /> {item.meta}</span>}
                  {item.views && <span>{item.views}</span>}
                </div>
              )}
            </div>
          </article>
        ))}
      </div>
      </>
      )}

      {/* Video Popup Modal */}
      {selectedVideo && (
        <div className="video-modal-backdrop" onClick={() => setSelectedVideo(null)}>
          <div className="video-modal-card" onClick={e => e.stopPropagation()}>
            <div className="video-modal-header">
              <h3>{selectedVideo.title}</h3>
              <button className="video-modal-close" onClick={() => setSelectedVideo(null)}>
                <Icon name="close" size={20} />
              </button>
            </div>
            <div className="video-modal-player">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${selectedVideo.videoId}?autoplay=1${selectedVideo.startAt ? `&start=${selectedVideo.startAt}` : ''}`}
                title={selectedVideo.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
            <div style={{ padding: '16px 20px', color: '#CBD5E1', fontSize: '13px' }}>
              <p style={{ margin: 0 }}>{selectedVideo.desc}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

// Dedicated Category Page Component (Home Loan, Personal Loan, etc.)
function CategoryPage({ category, go }) {
  const site = useSite()
  const leadForm = useLeadForm('product-page', { extra: { product: category.name } })
  const leadSent = leadForm.status === 'sent'
  // Local Category-tuned EMI calculator
  const emiPreset = category.emiPreset || { min: 100000, max: 10000000, defaultAmount: 2500000, defaultYears: 5, defaultRate: 10.5 }
  const [loanAmount, setLoanAmount] = useState(emiPreset.defaultAmount)
  const [loanYears, setLoanYears] = useState(emiPreset.defaultYears)
  const [loanRate, setLoanRate] = useState(emiPreset.defaultRate)

  const months = loanYears * 12
  const monthlyRate = loanRate / 1200
  const emi = monthlyRate === 0
    ? loanAmount / months
    : (loanAmount * monthlyRate * Math.pow(1 + monthlyRate, months)) / (Math.pow(1 + monthlyRate, months) - 1)
  const totalPayable = emi * months
  const interestPayable = totalPayable - loanAmount
  const principalShare = Math.round((loanAmount / totalPayable) * 100)

  return (
    <div className="category-page">
      {/* Category Hero */}
      <section className="category-hero">
        <div className="category-hero-inner">
          <div className="category-hero-copy">
            <nav className="category-breadcrumb" style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#B5CCE8', marginBottom: '14px' }}>
              <a href="/" onClick={go('/')} style={{ color: 'inherit', textDecoration: 'none' }}>Home</a>
              <span>›</span>
              <a href={category.type === 'loan' ? '/loan' : '/insurance'} onClick={go(category.type === 'loan' ? '/loan' : '/insurance')} style={{ color: 'inherit', textDecoration: 'none' }}>
                {category.type === 'loan' ? 'Loans' : 'Insurance'}
              </a>
              <span>›</span>
              <span style={{ color: 'var(--gold-300)', fontWeight: 600 }}>{category.name}</span>
            </nav>
            <div className="eyebrow eyebrow-light"><span></span> {category.heroTag}</div>
            <h1>
              {category.heroTitle}{' '}
              <em>{category.heroTitleEm}</em>
            </h1>
            <RichText className="category-hero-desc" text={category.heroDesc} />

            <div className="category-badges-row">
              {category.badges.map((b) => (
                <span className="category-badge-item" key={b}>
                  <Icon name="check" size={14} /> {b}
                </span>
              ))}
            </div>
          </div>

          {/* Quick Category Lead Capture Form */}
          <div className="hero-quick-card" style={{ maxWidth: '440px', margin: '0 auto' }}>
            <div className="hero-quick-card-head">
              <h2>Apply for {category.name}</h2>
              <span className="hero-quick-badge">Free Advisory</span>
            </div>

            {leadSent ? (
              <div className="form-success" style={{ padding: '24px 10px', textAlign: 'center' }}>
                <span style={{ margin: '0 auto 12px' }}><Icon name="check" size={24} /></span>
                <b style={{ fontSize: '18px', color: 'var(--heading)', display: 'block', marginBottom: '8px' }}>Application Dispatched!</b>
                <p style={{ color: 'var(--muted)', fontSize: '13.5px' }}>
                  Our {category.name} specialist will call you shortly with offers matched to your profile.
                </p>
                <button className="button button-gold" style={{ marginTop: '14px', width: '100%' }} onClick={leadForm.reset}>
                  Submit Another Inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={leadForm.onSubmit}>
                <div className="quick-input-group">
                  <label htmlFor="apply-name">Full Name</label>
                  <input id="apply-name" name="name" required autoComplete="name" placeholder="Enter your full name" />
                </div>

                <div className="quick-input-group">
                  <label htmlFor="apply-phone">Mobile Number</label>
                  <input id="apply-phone" name="phone" type="tel" inputMode="numeric" autoComplete="tel" required placeholder="10-digit mobile number" />
                </div>

                <div className="quick-input-group">
                  <label htmlFor="apply-amount">Required {category.type === 'loan' ? 'Loan Amount' : 'Sum Assured'}</label>
                  <select id="apply-amount" name="amount" defaultValue="">
                    <option value="">Not sure yet</option>
                    <option>Up to ₹10 Lakhs</option>
                    <option>₹10 – 25 Lakhs</option>
                    <option>₹25 – 50 Lakhs</option>
                    <option>₹50 Lakhs – ₹1 Crore</option>
                    <option>₹1 – 5 Crore</option>
                    <option>Above ₹5 Crore</option>
                  </select>
                </div>

                <div className="quick-input-group">
                  <label htmlFor="apply-city">Your City</label>
                  <input id="apply-city" name="city" required autoComplete="address-level2" placeholder="e.g. Mumbai, Indore, Delhi NCR" />
                </div>

                {leadForm.error && <p className="form-error" role="alert">{leadForm.error}</p>}
                <button className="button button-gold" style={{ width: '100%', marginTop: '6px' }} type="submit" disabled={leadForm.sending}>
                  {leadForm.sending ? 'Sending…' : <>Check Best Offers <Icon name="arrow" size={16} /></>}
                </button>

                <div className="quick-guarantee">
                  <Icon name="shield" size={14} />
                  <span>100% Free · {site.stats.partnerBanks}+ Partner Institutions · Zero CIBIL Drop</span>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Key Highlights Bar */}
      <section className="category-highlights-bar">
        <div className="highlights-grid">
          {category.highlights.map((h, i) => (
            <div className="highlight-box" key={i}>
              <small>{h.label}</small>
              <strong>{h.value} <span>{h.suffix}</span></strong>
            </div>
          ))}
        </div>
      </section>

      {/* Partner table: rates, fees and limits are quoted live by advisors, never hard-coded */}
      {category.partners?.length > 0 && (
        <section className="category-table-section">
          <div className="bank-table-card">
            <div className="section-heading" style={{ marginBottom: '28px' }}>
              <div>
                <div className="eyebrow"><span></span> {category.type === 'loan' ? 'LENDING PARTNERS' : 'INSURANCE PARTNERS'}</div>
                <h2>Compare {category.name} Offers from <em>Trusted Partners</em></h2>
              </div>
              <p>
                {category.type === 'loan'
                  ? 'Interest rates, fees and loan amounts are set by each lender based on your profile. Our advisor brings you live offers so you can compare them side by side.'
                  : 'Premiums and cover depend on your age, health and the plan you choose. Our advisor brings you live quotes so you can compare them side by side.'}
              </p>
            </div>

            <div className="bank-rate-table-wrap">
              <table className="bank-rate-table partner-table">
                <thead>
                  <tr>
                    <th>{category.type === 'loan' ? 'Lender' : 'Insurer'}</th>
                    <th>Type</th>
                    <th>Offer</th>
                  </tr>
                </thead>
                <tbody>
                  {category.partners.map((p) => (
                    <tr key={p.name}>
                      <td>
                        <div className="bank-name-cell">
                          <BankLogo name={p.name} file={p.logo} />
                          <span>{p.name}</span>
                        </div>
                      </td>
                      <td><span className="partner-type">{p.type}</span></td>
                      <td>
                        <a href="#contact" data-product={category.name} className="button button-gold" style={{ padding: '8px 16px', fontSize: '12px' }}>
                          {category.type === 'loan' ? 'Get live offer' : 'Get a quote'}
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* Long-form guide (SEO content) */}
      {category.guide?.length > 0 && (
        <section className="category-guide-section">
          <div className="category-guide">
            <div className="eyebrow"><span></span> {category.name.toUpperCase()} GUIDE</div>
            <h2>Everything you need to know about <em>{category.name}</em></h2>
            <div className="category-guide-grid">
              {category.guide.map((g) => (
                <GuideCard key={g.heading} heading={g.heading} body={g.body} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Category Specific EMI Calculator (for Loans) */}
      {category.type === 'loan' && (
        <section className="emi-section" style={{ background: 'var(--card)' }}>
          <div className="emi-container">
            <div className="section-heading">
              <div>
                <div className="eyebrow"><span></span> CUSTOMIZED CALCULATOR</div>
                <h2>{category.name} <em>EMI Calculator</em></h2>
              </div>
              <p>Fine-tune your desired sanction amount, tenure and interest rate to plan monthly cash flow.</p>
            </div>

            <div className="emi-layout">
              <div className="emi-controls">
                <label className="emi-control">
                  <span className="emi-label-row">
                    <b>Loan Amount</b>
                    <span className="emi-value">
                      <span>₹</span>
                      <input
                        type="number"
                        min={emiPreset.min}
                        max={emiPreset.max}
                        step={25000}
                        value={loanAmount}
                        onChange={e => setLoanAmount(Math.min(emiPreset.max, Math.max(emiPreset.min, Number(e.target.value))))}
                      />
                    </span>
                  </span>
                  <input
                    className="emi-range"
                    aria-label="Loan amount slider"
                    type="range"
                    min={emiPreset.min}
                    max={emiPreset.max}
                    step={25000}
                    value={loanAmount}
                    onChange={e => setLoanAmount(Number(e.target.value))}
                  />
                  <span className="emi-limits">
                    <small>{formatINR(emiPreset.min)}</small>
                    <small>{formatINR(emiPreset.max)}</small>
                  </span>
                </label>

                <label className="emi-control">
                  <span className="emi-label-row">
                    <b>Tenure (Years)</b>
                    <span className="emi-value">
                      <input
                        type="number"
                        min={1}
                        max={30}
                        step={1}
                        value={loanYears}
                        onChange={e => setLoanYears(Math.min(30, Math.max(1, Number(e.target.value))))}
                      />
                      years
                    </span>
                  </span>
                  <input
                    className="emi-range"
                    aria-label="Tenure slider"
                    type="range"
                    min={1}
                    max={30}
                    step={1}
                    value={loanYears}
                    onChange={e => setLoanYears(Number(e.target.value))}
                  />
                  <span className="emi-limits">
                    <small>1 Year</small>
                    <small>30 Years</small>
                  </span>
                </label>

                <label className="emi-control">
                  <span className="emi-label-row">
                    <b>Interest Rate (% p.a.)</b>
                    <span className="emi-value">
                      <input
                        type="number"
                        min={5}
                        max={24}
                        step={0.05}
                        value={loanRate}
                        onChange={e => setLoanRate(Math.min(24, Math.max(5, Number(e.target.value))))}
                      />
                      % p.a.
                    </span>
                  </span>
                  <input
                    className="emi-range"
                    aria-label="Interest rate slider"
                    type="range"
                    min={5}
                    max={24}
                    step={0.05}
                    value={loanRate}
                    onChange={e => setLoanRate(Number(e.target.value))}
                  />
                  <span className="emi-limits">
                    <small>5.0%</small>
                    <small>24.0%</small>
                  </span>
                </label>
              </div>

              <div className="emi-result">
                <div className="emi-summary">
                  <span>Estimated Monthly Repayment</span>
                  <strong>{formatINR(emi)}</strong>
                </div>

                <div className="emi-breakdown">
                  <div className="emi-donut" style={{ '--principal': `${principalShare}%` }}>
                    <div>
                      <b>{principalShare}%</b>
                      <small>Principal</small>
                    </div>
                  </div>
                  <dl>
                    <div>
                      <dt>Principal Sanction</dt>
                      <dd>{formatINR(loanAmount)}</dd>
                    </div>
                    <div>
                      <dt>Total Interest Payable</dt>
                      <dd>{formatINR(interestPayable)}</dd>
                    </div>
                    <div>
                      <dt>Total Repayment</dt>
                      <dd>{formatINR(totalPayable)}</dd>
                    </div>
                  </dl>
                </div>

                <div className="emi-actions">
                  <a className="button button-gold" href="#contact">Apply for this EMI <Icon name="arrow" size={16} /></a>
                  <a className="button button-outline" href={telHref(site.phone)}>Call Advisor</a>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Eligibility & Documentation Section */}
      <section className="eligibility-section">
        <div className="eligibility-grid">
          <div className="eligibility-card">
            <h3><Icon name="check" size={22} /> Eligibility Criteria</h3>
            {category.eligibilitySalaried && category.eligibilitySalaried.length > 0 && (
              <div style={{ marginBottom: '18px' }}>
                <b style={{ display: 'block', fontSize: '13px', color: 'var(--heading)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  For Salaried Applicants:
                </b>
                <ul className="eligibility-list">
                  {category.eligibilitySalaried.map((item, i) => (
                    <li key={i}><Icon name="check" size={16} /> {item}</li>
                  ))}
                </ul>
              </div>
            )}
            {category.eligibilitySelfEmployed && category.eligibilitySelfEmployed.length > 0 && (
              <div>
                <b style={{ display: 'block', fontSize: '13px', color: 'var(--heading)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  For Self-Employed &amp; Business Owners:
                </b>
                <ul className="eligibility-list">
                  {category.eligibilitySelfEmployed.map((item, i) => (
                    <li key={i}><Icon name="check" size={16} /> {item}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="eligibility-card">
            <h3><Icon name="award" size={22} /> Required Documents Checklist</h3>
            <p style={{ fontSize: '13px', color: 'var(--muted)', marginBottom: '16px' }}>
              Parker’s provides free doorstep document collection across {site.stats.cities}+ cities in India.
            </p>
            <ul className="eligibility-list">
              {category.documents.map((doc, i) => (
                <li key={i}><Icon name="check" size={16} /> {doc}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 4-Step Loan Journey */}
      <ProductFlow />

      {/* Bottom Conversion Banner */}
      <section className="dsa-banner">
        <div className="dsa-pattern"></div>
        <div className="dsa-inner">
          <div>
            <div className="eyebrow eyebrow-light"><span></span> 100% FREE BORROWER ADVISORY</div>
            <h2>Ready to get sanctioned for <em>{category.name}?</em></h2>
            <p>
              Compare {site.stats.partnerBanks}+ lenders, unlock preferential rates, and let our senior consultants manage all bank processing from start to finish.
            </p>
          </div>
          <a href="#contact" className="button button-gold">
            Apply with Parker’s <Icon name="arrow" size={17} />
          </a>
        </div>
      </section>
    </div>
  )
}

// Inner Pages (Products, About, DSA, Blog, Contact, Team)
const standardPagePaths = ['/', '/products', '/about-us', '/dsa', '/loan', '/insurance', '/blog', '/contact', '/team', '/emi-calculator', '/privacy-policy', '/grievance-redressal-mechanism', '/gallery']
// Old WordPress links end with a slash (/home-loan/): show the page and tidy the address bar
function currentPath() {
  const { pathname, search, hash } = window.location
  const clean = (pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname).toLowerCase() || '/'
  if (clean !== pathname) window.history.replaceState(window.history.state, '', clean + search + hash)
  return clean
}

const isRoute = (path) => standardPagePaths.includes(path) || /^\/blog\/[a-z0-9-]+$/.test(path) || /^\/[a-z0-9-]+$/.test(path)

function NotFound({ go }) {
  return (
    <section className="section-pad not-found">
      <span className="not-found-code">404</span>
      <h1>We couldn’t find that page</h1>
      <p>The page may have moved or is no longer available. Explore our products or talk to an advisor.</p>
      <div className="not-found-actions">
        <a className="button button-gold" href="/products" onClick={go('/products')}>View all products <Icon name="arrow" size={16} /></a>
        <a className="button button-outline" href="/" onClick={go('/')}>Go to home page</a>
      </div>
    </section>
  )
}

function InnerPage({ page, go }) {
  const site = useSite()
  const { loanProducts, coverProducts } = useCatalog()
  const team = useTeam()
  const spotlight = team.find((m) => m.spotlight) || team[0] || defaultTeam[0]
  const contactForm = useLeadForm('contact-page')
  const formSent = contactForm.status === 'sent'
  const titles = {
    products: ['Financial Solutions Suite', `Tailored loan and insurance options from ${site.stats.partnerBanks}+ leading partner banks.`],
    'about-us': ['About Parker’s', `${site.stats.years}+ years of people-first financial consulting with pan-India reach.`],
    dsa: ['Grow with Parker’s DSA Network', 'Partner with India’s leading financial distribution platform.'],
    loan: ['Comprehensive Loan Solutions', 'Find the right funding for your home, business or personal needs.'],
    insurance: ['Insurance & Protection Plans', 'Comprehensive family, health, term life and asset coverage.'],
    blog: ['The Parker’s Journal', 'Authoritative insights and guides for smarter financial decisions.'],
    contact: ['Let’s Start a Conversation', 'Connect with our senior advisors for free, impartial guidance.'],
    team: ['Leadership & Expertise', 'Decades of combined financial services and banking experience.']
  }
  const [title, description] = titles[page] || titles.products

  return (
    <div className="inner-page">
      {page !== 'about-us' && (
        <section className={`page-hero${page === 'products' ? ' page-hero-center' : ''}`}>
          <div className="page-hero-inner">
            <div className="eyebrow eyebrow-light"><span></span> PARKER’S CONSULTINGS</div>
            <h1>{title}</h1>
            <p>{description}</p>
            {page === 'dsa'
              ? <button type="button" className="button button-gold" onClick={() => window.dispatchEvent(new Event('open-dsa-apply'))}>Become a DSA Partner <Icon name="arrow" size={16} /></button>
              : <a className="button button-gold" href="#contact">Consult an Expert <Icon name="arrow" size={16} /></a>}
          </div>
        </section>
      )}

      {page === 'products' && <ProductsCatalog go={go} />}

      {(page === 'loan' || page === 'insurance') && (
        <section className="section-pad">
          <div className="product-grid">
            {(page === 'loan' ? loanProducts : coverProducts).map((item, i) => (
              <ProductCard key={item.name} item={item} index={i} insurance={page === 'insurance'} go={go} />
            ))}
          </div>
        </section>
      )}

      {page === 'team' && (
        <section className="section-pad">
          <LeadershipSection team={team} />
        </section>
      )}

      {page === 'about-us' && (
        <div className="about-page-wrap">
          {/* Left-Aligned Premium Corporate Hero */}
          <section className="about-split-hero">
            <div className="about-split-inner">
              <div className="about-hero-left">
                <nav className="category-breadcrumb" style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: 'var(--muted)', marginBottom: '14px' }}>
                  <a href="/" onClick={go('/')} style={{ color: 'inherit', textDecoration: 'none' }}>Home</a>
                  <span>›</span>
                  <span style={{ color: 'var(--heading)', fontWeight: 700 }}>About Us</span>
                </nav>

                <div className="eyebrow"><span></span> CORPORATE PROFILE &amp; LEGACY (ESTD. {site.stats.foundedYear})</div>
                <h1>Financing India’s Ambitions with <em>Transparency, Scale &amp; Integrity</em></h1>
                <p>
                  <strong>Parker’s Consulting &amp; Ventures Private Limited</strong> is India’s premier corporate Direct Selling Agent (DSA) and institutional financial advisory network. Founded with the mission to eliminate high borrowing spreads and branch bureaucracy, we connect retail borrowers, SMEs, and corporate enterprises with {site.stats.partnerBanks}+ leading private banks, PSU Banks (Public Sector Undertakings), and NBFCs nationwide.
                </p>
                <p className="sub-lede">
                  Headquartered at Apollo Square, Indore, our distribution infrastructure operates across {site.stats.cities}+ cities in {site.stats.states}+ states. We leverage institutional volume to negotiate lower interest rates — completely free of consulting charges to borrowers.
                </p>

                <ul className="about-props-list">
                  <li><Icon name="check" size={16} /> 100% Free Advisory for Borrowers</li>
                  <li><Icon name="check" size={16} /> Pre-Negotiated Institutional Rates</li>
                  <li><Icon name="check" size={16} /> Free Doorstep Document Pickup</li>
                  <li><Icon name="check" size={16} /> 48-Hour In-Principle Sanctions</li>
                </ul>

                <div className="about-hero-actions">
                  <a className="button button-gold" href="#contact">Consult a Senior Advisor <Icon name="arrow" size={16} /></a>
                  <a className="button button-outline" href="/dsa" onClick={go('/dsa')}>Become a DSA Partner ↗</a>
                </div>
              </div>

              <div className="about-hero-right">
                <div className="about-stats-grid">
                  <div className="about-stat-card">
                    <b>{site.stats.years}+</b>
                    <small>Years Financial Legacy (Since {site.stats.foundedYear})</small>
                  </div>
                  <div className="about-stat-card">
                    <b>{site.stats.cities}+</b>
                    <small>Cities Connected Across {site.stats.states}+ States</small>
                  </div>
                  <div className="about-stat-card">
                    <b>{site.stats.insurancePartners}+</b>
                    <small>Insurance Partners Across General, Health &amp; Life</small>
                  </div>
                  <div className="about-stat-card">
                    <b>{site.stats.partnerBanks}+</b>
                    <small>Partner Banks &amp; NBFC Lenders</small>
                  </div>
                </div>

                <div className="about-trust-callout">
                  <div className="about-trust-callout-icon">
                    <Icon name="star" size={24} />
                  </div>
                  <p>
                    <strong>Rated {site.stats.rating} / 5.0 Across India</strong>
                    Trusted by {site.stats.borrowers}+ borrowers and {site.stats.dsaPartners}+ channel DSA partners nationwide.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Vision & Mission Section */}
          <section className="section-pad">
            <div className="section-heading-left">
              <div className="eyebrow"><span></span> PURPOSE &amp; GUIDING PRINCIPLES</div>
              <h2>Driven by Our Commitment to <em>Delight Borrowers &amp; Partners</em></h2>
              <p>Our twin foundations are absolute transparency for retail &amp; SME borrowers, and high-growth infrastructure for our channel partners.</p>
            </div>

            <div className="vision-mission-grid">
              <div className="vision-card">
                <div className="vision-card-icon">
                  <Icon name="award" size={26} />
                </div>
                <h3>Our Vision</h3>
                <p>
                  <strong>“Customer Delight &amp; Business Partner Delight.”</strong> To be India’s most ethical, transparent, and technologically advanced credit distribution network — ensuring that every Indian borrower accesses the lowest negotiated interest rate without paying a single rupee in consulting charges.
                </p>
              </div>

              <div className="vision-card">
                <div className="vision-card-icon">
                  <Icon name="shield" size={26} />
                </div>
                <h3>Our Mission</h3>
                <p>
                  To eliminate borrowing friction and paperwork hurdles across Tier 1, 2, and 3 cities by combining institutional negotiation power with free doorstep document collection, unbiased multi-bank comparison, and 48-hour rapid in-principle sanctions.
                </p>
              </div>
            </div>

            {/* Managing Director (MD) Spotlight Section */}
            <div className="md-spotlight-section">
              <div className="md-layout">
                <div className="md-avatar-wrap">
                  <div className={`md-portrait${spotlight.photo ? ' has-photo' : ''}`}>
                    {spotlight.photo
                      ? <img src={spotlight.photo} alt={spotlight.name} />
                      : <span className="md-initials">{initialsOf(spotlight.name)}</span>}
                    <span className="md-verified-badge" title="Verified Managing Director">
                      <Icon name="check" size={18} />
                    </span>
                  </div>
                  <h3>{spotlight.name}</h3>
                  <span>{spotlight.designation}</span>
                </div>

                <div className="md-quote-content">
                  <div className="eyebrow eyebrow-light"><span></span> MESSAGE FROM THE MANAGING DIRECTOR</div>
                  <p className="md-quote-text">
                    “{site.mdMessage.quote}”
                  </p>
                  {site.mdMessage.credentials?.length > 0 && (
                    <div className="md-credentials">
                      {site.mdMessage.credentials.map((c, i) => (
                        <span key={c}><Icon name={['award', 'briefcase', 'check', 'star', 'shield'][i % 5]} size={15} /> {c}</span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Core Leadership Team Section */}
            <LeadershipSection team={team} />

            {/* Corporate Journey Timeline */}
            <div style={{ marginTop: '60px' }}>
              <div className="section-heading-left">
                <div className="eyebrow"><span></span> CORPORATE MILESTONES</div>
                <h2>Two Decades of <em>Strategic Growth</em></h2>
                <p>From a regional financial advisory pioneer in 2003 to a nationwide credit distribution powerhouse.</p>
              </div>

              <div className="timeline-grid">
                <div className="timeline-item">
                  <span className="timeline-year">2003</span>
                  <b>Central India Inception</b>
                  <p>Founded pioneering financial consulting services under Finance Solution Services, assisting retail borrowers in Madhya Pradesh.</p>
                </div>

                <div className="timeline-item">
                  <span className="timeline-year">2016</span>
                  <b>Enterprise Expansion</b>
                  <p>Launched Aadrika Information Services Private Limited, providing structured MSME credit networks and tech-enabled file processing.</p>
                </div>

                <div className="timeline-item">
                  <span className="timeline-year">2021</span>
                  <b>Corporate DSA Flagship</b>
                  <p>Incorporated Parker’s Consulting &amp; Ventures Private Limited, uniting retail loans, LAP, business funding, and insurance under one roof.</p>
                </div>

                <div className="timeline-item">
                  <span className="timeline-year">2026</span>
                  <b>Pan-India Powerhouse</b>
                  <p>Serving borrowers across {site.stats.cities}+ cities, partnering with {site.stats.partnerBanks}+ leading banks and {site.stats.insurancePartners}+ insurers.</p>
                </div>
              </div>
            </div>
          </section>

          {/* Pan-India Presence Map */}
          <PresenceMap />
        </div>
      )}

      {page === 'dsa' && <DsaPage go={go} />}

      {page === 'blog' && <BlogList go={go} />}

      {page === 'contact' && (
        <section className="section-pad">
          <div className="contact-card">
            <div className="contact-copy">
              <div className="eyebrow eyebrow-light"><span></span> DIRECT ASSISTANCE</div>
              <h2>Connect with our <em>Senior Advisors</em></h2>
              <p>Call, email, or request an instant callback. We provide 100% free consultation for all loans and insurance.</p>
              <a className="contact-phone" href={telHref(site.phone)}>
                <span><Icon name="phone" size={20} /></span> {site.phone}
              </a>
              <a className="contact-mail" href={`mailto:${site.email}`}>
                <span><Icon name="mail" size={16} /></span> {site.email}
              </a>
            </div>
            <form className="contact-form" onSubmit={contactForm.onSubmit}>
              <div className="form-title">
                {formSent ? 'Request Received' : 'Request Callback'}
                <span>★</span>
              </div>
              {formSent ? (
                <div className="form-success">
                  <span><Icon name="check" size={24} /></span>
                  <b>Thank you!</b>
                  <p>Our senior financial advisor will call you shortly on business days.</p>
                  <button className="button button-gold" type="button" onClick={contactForm.reset}>Submit another inquiry</button>
                </div>
              ) : (
                <>
                  <label>Full Name<input name="name" required autoComplete="name" placeholder="Your full name" /></label>
                  <label>Mobile Number<input name="phone" required type="tel" inputMode="numeric" autoComplete="tel" placeholder="10-digit mobile number" /></label>
                  <label>Interested In
                    <select name="product" required defaultValue="">
                      <option value="" disabled>Select financial solution</option>
                      <option>Home Loan</option>
                      <option>Personal Loan</option>
                      <option>Business Loan</option>
                      <option>Loan Against Property</option>
                      <option>Lease Rental Discounting (LRD)</option>
                      <option>Insurance Solutions</option>
                      <option>Become a DSA Partner</option>
                    </select>
                  </label>
                  <label>Message (optional)<textarea name="message" rows={3} maxLength={2000} placeholder="Tell us briefly what you need" /></label>
                  {contactForm.error && <p className="form-error" role="alert">{contactForm.error}</p>}
                  <button className="button button-gold" type="submit" disabled={contactForm.sending}>
                    {contactForm.sending ? 'Sending…' : <>Submit Request <Icon name="arrow" size={16} /></>}
                  </button>
                </>
              )}
            </form>
          </div>
        </section>
      )}
    </div>
  )
}

// Master Application Component
function App() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(null)
  // After a menu item is clicked, that menu fades out and stays closed until the mouse comes back to it
  const [pickedMenu, setPickedMenu] = useState(null)
  const [pickedSlug, setPickedSlug] = useState(null)
  const [isScrolled, setIsScrolled] = useState(false)
  const [scrollProgress, setScrollProgress] = useState(0)
  const [quickLoanType, setQuickLoanType] = useState('Home Loan')
  const [quickAmount, setQuickAmount] = useState('₹15 Lakhs – ₹30 Lakhs')
  const [quickPhone, setQuickPhone] = useState('')
  const [eligibility, setEligibility] = useState({ open: false, product: '' })
  const [site, siteReady] = useSiteSettings()
  const siteLanguage = useSiteLanguage()
  // Resume a language chosen on an earlier visit, once we know the menu is switched on
  useEffect(() => { if (siteReady) resumeLanguage(site.showLanguage) }, [siteReady, site.showLanguage])
  const catalog = useProductCatalog()
  const { loanProducts, coverProducts, loanCategories, insuranceCategories, allCategoriesMap } = catalog
  const heroForm = useLeadForm('hero-quick-check')
  const homeForm = useLeadForm('home-contact')
  const closeEligibility = useCallback(() => setEligibility((s) => ({ ...s, open: false })), [])

  // Any link to #contact: scroll to the page's own contact form if it has one, otherwise open the eligibility pop-up
  useEffect(() => {
    const onClick = (e) => {
      const link = e.target.closest?.('a[href="#contact"]')
      if (!link || e.defaultPrevented || e.metaKey || e.ctrlKey) return
      e.preventDefault()
      const target = document.getElementById('contact')
      if (target && !link.classList.contains('nav-cta')) {
        target.scrollIntoView({ behavior: 'smooth' })
      } else {
        setMenuOpen(false)
        setEligibility({ open: true, product: link.dataset.product || '' })
      }
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])

  const startPath = currentPath()
  const initialPath = isRoute(startPath) ? startPath : '/'
  const [activePage, setActivePage] = useState(initialPath)
  const mainRef = useRef(null)
  const firstRoute = useRef(true)
  // New page fades in instead of switching abruptly
  useEffect(() => {
    if (firstRoute.current) { firstRoute.current = false; return }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    mainRef.current?.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 380, easing: 'ease-out' })
  }, [activePage])

  useEffect(() => {
    const handleScroll = () => {
      const totalScroll = document.documentElement.scrollHeight - window.innerHeight
      if (totalScroll > 0) {
        setScrollProgress((window.scrollY / totalScroll) * 100)
      }
      setIsScrolled(window.scrollY > 40)
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    const syncPath = () => { const p = currentPath(); setActivePage(isRoute(p) ? p : '/') }
    window.addEventListener('popstate', syncPath)
    return () => window.removeEventListener('popstate', syncPath)
  }, [])

  useEffect(() => {
    const categorySlug = activePage.startsWith('/') ? activePage.slice(1) : activePage
    const currentCategory = allCategoriesMap[categorySlug]
    if (!activePage.startsWith('/blog/')) {
      applySeo(activePage, currentCategory) // articles set their own SEO once loaded
      trackPageView(activePage)
    }
  }, [activePage, allCategoriesMap])

  const go = (path) => (event) => {
    if (event) event.preventDefault()
    window.history.pushState({}, '', path)
    setActivePage(path.split(/[?#]/)[0])
    setMenuOpen(false)
    setDropdownOpen(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Menu item clicked: highlight it, let the menu fade out, open the page
  const pickFromMenu = (menu, slug) => (event) => {
    setPickedMenu(menu)
    setPickedSlug(slug)
    window.setTimeout(() => setPickedSlug(null), 600)
    go(slug)(event)
  }

  // Check if current route matches a dedicated category page
  const categorySlug = activePage.startsWith('/') ? activePage.slice(1) : activePage
  const currentCategory = allCategoriesMap[categorySlug]
  // Single-segment paths that are neither a page nor a product: wait for live products, then 404
  const knownPage = standardPagePaths.includes(activePage) || activePage.startsWith('/blog/') || Boolean(currentCategory)
  const awaitingCatalog = !knownPage && !catalog.ready

  return (
    <SiteContext.Provider value={site}>
    <CatalogContext.Provider value={catalog}>
      <EligibilityModal open={eligibility.open} initialProduct={eligibility.product} onClose={closeEligibility} />

      {/* Top Scroll Progress Indicator */}
      <div className="scroll-progress-bar" style={{ width: `${scrollProgress}%` }} />

      {/* Topline Notification */}
      <div className="topline">
        <div className="top-inner">
          <div className="top-badge">
            {site.topBadge && <span className="top-badge-gold">{site.topBadge}</span>}
            {site.topTagline && <span>| {site.topTagline}</span>}
          </div>
          <div className="top-links">
            {site.showLanguage && <LanguagePicker />}
            {site.phone && <a href={telHref(site.phone)}><Icon name="phone" size={13} /> {site.phone}</a>}
            {site.email && <a href={`mailto:${site.email}`}><Icon name="mail" size={13} /> {site.email}</a>}
            <div className="top-socials">
              <SocialLinks site={site} />
            </div>
          </div>
        </div>
      </div>

      {/* Announcement Marquee */}
      <AnnouncementBar site={site} go={go} />

      {/* Sticky Header with Luxury Nav & Hover Dropdowns */}
      <header className={`site-header ${isScrolled ? 'scrolled' : ''}`}>
        <div className="header-container">
          <a className="brand notranslate" translate="no" href="/" onClick={go('/')}>
            <img className="brand-logo" src={parkerLogo} alt="" width="97" height="144" />
            <div className="brand-text">
              <span className="brand-name">Parker’s</span>
              <span className="brand-tagline">Consulting &amp; Ventures <span>Pvt. Ltd.</span></span>
            </div>
          </a>

          <div className="header-actions">
            {site.showLanguage && <LanguagePicker className="lang-picker-mobile" />}
            <ThemeToggle />
            <button className="menu-toggle" onClick={() => { setPickedMenu(null); setMenuOpen(!menuOpen) }} aria-label="Toggle menu">
              <Icon name={menuOpen ? 'close' : 'menu'} size={26} />
            </button>
          </div>

          <nav className={menuOpen ? 'nav-open' : ''}>
            <a className={activePage === '/' ? 'active' : ''} href="/" onClick={go('/')}>
              Home
            </a>
            <a className={activePage === '/about-us' ? 'active' : ''} href="/about-us" onClick={go('/about-us')}>
              About Us
            </a>
            {/* Hover Sub-Menu for Loans (Ruloans-inspired mega dropdown) */}
            <div
              className={`nav-item-dropdown ${dropdownOpen === 'loans' ? 'open' : ''}${pickedMenu === 'loans' ? ' just-picked' : ''}`}
              onMouseEnter={() => { setPickedMenu(null); setDropdownOpen('loans') }}
              onMouseLeave={() => setDropdownOpen(null)}
            >
              <button
                className={`nav-dropdown-trigger ${activePage.includes('loan') || activePage.includes('capital') ? 'active' : ''}`}
                onClick={(e) => {
                  e.preventDefault()
                  setPickedMenu(null)
                  setDropdownOpen(dropdownOpen === 'loans' ? null : 'loans')
                }}
                aria-expanded={dropdownOpen === 'loans'}
              >
                Loans <Icon name="chevronDown" size={13} />
              </button>
              <div className="nav-dropdown-menu mega-menu">
                <div className="mega-menu-grid">
                  {loanCategories.map((item) => (
                    <a
                      key={item.id}
                      className={`dropdown-link${pickedSlug === item.slug ? ' is-picked' : ''}`}
                      href={item.slug}
                      onClick={pickFromMenu('loans', item.slug)}
                    >
                      <span className="dropdown-link-icon">
                        <Icon name={item.icon} size={18} />
                      </span>
                      <span className="dropdown-link-text">
                        <b>{item.name}</b>
                        <small>{item.shortDesc}</small>
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            </div>

            {/* Hover Sub-Menu for Insurance */}
            <div
              className={`nav-item-dropdown ${dropdownOpen === 'insurance' ? 'open' : ''}${pickedMenu === 'insurance' ? ' just-picked' : ''}`}
              onMouseEnter={() => { setPickedMenu(null); setDropdownOpen('insurance') }}
              onMouseLeave={() => setDropdownOpen(null)}
            >
              <button
                className={`nav-dropdown-trigger ${activePage.includes('insurance') ? 'active' : ''}`}
                onClick={(e) => {
                  e.preventDefault()
                  setPickedMenu(null)
                  setDropdownOpen(dropdownOpen === 'insurance' ? null : 'insurance')
                }}
                aria-expanded={dropdownOpen === 'insurance'}
              >
                Insurance <Icon name="chevronDown" size={13} />
              </button>
              <div className="nav-dropdown-menu mega-menu">
                <div className="mega-menu-grid">
                {insuranceCategories.map((item) => (
                  <a
                    key={item.id}
                    className={`dropdown-link${pickedSlug === item.slug ? ' is-picked' : ''}`}
                    href={item.slug}
                    onClick={pickFromMenu('insurance', item.slug)}
                  >
                    <span className="dropdown-link-icon">
                      <Icon name={item.icon} size={18} />
                    </span>
                    <span className="dropdown-link-text">
                      <b>{item.name}</b>
                      <small>{item.shortDesc}</small>
                    </span>
                  </a>
                ))}
                </div>
              </div>
            </div>

            <a className={activePage === '/products' ? 'active' : ''} href="/products" onClick={go('/products')}>
              All Products
            </a>

            <a className={activePage === '/dsa' ? 'active' : ''} href="/dsa" onClick={go('/dsa')}>
              Become a Partner
            </a>
            <a className={activePage === '/blog' ? 'active' : ''} href="/blog" onClick={go('/blog')}>
              Blog
            </a>
            <a className={activePage === '/contact' ? 'active' : ''} href="/contact" onClick={go('/contact')}>
              Contact
            </a>

            <a className="nav-cta" href="#contact">
              Check Free Eligibility <Icon name="arrow" size={15} />
            </a>
          </nav>
        </div>
      </header>

      {/* Main Content Area */}
      <main ref={mainRef}>
        {awaitingCatalog ? (
          <div className="page-loading" aria-busy="true" />
        ) : currentCategory ? (
          <CategoryPage key={currentCategory.id} category={currentCategory} go={go} />
        ) : !knownPage ? (
          <NotFound go={go} />
        ) : legalPages[categorySlug] ? (
          <LegalPage page={legalPages[categorySlug]} />
        ) : activePage === '/emi-calculator' ? (
          <EmiCalculatorPage />
        ) : activePage === '/gallery' ? (
          <GalleryPage />
        ) : activePage.startsWith('/blog/') ? (
          <BlogPost key={activePage} slug={activePage.slice(6)} go={go} />
        ) : activePage === '/' ? (
          <>
            {/* High-Impact Luxury Hero Section */}
            <section className="hero" id="home">
              <div className="hero-grid"></div>
              <div className="hero-inner">
                <div className="hero-copy">
                  <div className="hero-badge-tag">
                    <span className="hero-badge-dot"></span>
                    <span>{site.stats.partnerBanks}+ PARTNER BANKS &amp; NBFCs · ZERO CHARGES</span>
                  </div>

                  <h1>
                    Financing India’s Ambitions with
                    <span className="hero-typewriter-wrap">
                      {/* Text that changes letter by letter can't be translated: show a fixed phrase in other languages */}
                      {siteLanguage !== 'en' ? <span>Lowest Interest Home Loans</span> : (
                        <Suspense fallback={<span>Lowest Interest Home Loans</span>}><HeroTypewriter /></Suspense>
                      )}
                    </span>
                  </h1>

                  <p>
                    Compare {site.stats.partnerBanks}+ leading banks &amp; NBFCs, secure pre-negotiated interest rates, and experience hassle-free doorstep approval with India’s trusted financial advisory.
                  </p>

                  <div className="hero-actions">
                    <a href="/loan" onClick={go('/loan')} className="button button-gold">
                      Explore Loan Solutions <Icon name="arrow" size={17} />
                    </a>
                    <a href="/emi-calculator" onClick={go('/emi-calculator')} className="button button-outline">
                      Calculate EMI <span>↗</span>
                    </a>
                  </div>

                  <div className="hero-points">
                    <span><i>✓</i> 100% Free Advisory</span>
                    <span><i>✓</i> {site.stats.partnerBanks}+ Leading Lenders</span>
                    <span><i>✓</i> Doorstep Document Pickup</span>
                  </div>
                </div>

                {/* Instant Eligibility Box right in Hero */}
                <div className="hero-quick-card">
                  <div className="hero-quick-card-head">
                    <h2>Check Loan Eligibility</h2>
                    <span className="hero-quick-badge">Free Instant Check</span>
                  </div>

                  {heroForm.status === 'sent' ? (
                  <div className="hero-quick-success" role="status">
                    <span><Icon name="check" size={22} /></span>
                    <b>Thank you! We’ve received your request.</b>
                    <p>A Parker’s advisor will call you shortly with offers for your {quickLoanType.toLowerCase()}.</p>
                    <button type="button" className="button button-outline" onClick={heroForm.reset}>Check another loan</button>
                  </div>
                ) : (
                  <form onSubmit={heroForm.onSubmit}>
                    <div className="quick-input-group">
                      <label htmlFor="hero-loan-type">Select Loan Type</label>
                      <select id="hero-loan-type" name="product" value={quickLoanType} onChange={e => setQuickLoanType(e.target.value)}>
                        <option>Home Loan</option>
                        <option>Personal Loan</option>
                        <option>Business Loan</option>
                        <option>Loan Against Property</option>
                        <option>Lease Rental Discounting (LRD)</option>
                        <option>Education Loan</option>
                        <option>Car Loan</option>
                      </select>
                    </div>

                    <div className="quick-input-group">
                      <label htmlFor="hero-amount">Required Loan Amount</label>
                      <select id="hero-amount" name="amount" value={quickAmount} onChange={e => setQuickAmount(e.target.value)}>
                        <option>₹5 Lakhs – ₹15 Lakhs</option>
                        <option>₹15 Lakhs – ₹30 Lakhs</option>
                        <option>₹30 Lakhs – ₹50 Lakhs</option>
                        <option>₹50 Lakhs – ₹1 Crore</option>
                        <option>₹1 Crore – ₹5 Crore</option>
                        <option>Above ₹5 Crore</option>
                      </select>
                    </div>

                    <div className="quick-input-group">
                      <label htmlFor="hero-phone">Mobile Number</label>
                      <input
                        id="hero-phone"
                        name="phone"
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel"
                        required
                        placeholder="10-digit mobile number"
                        value={quickPhone}
                        onChange={e => setQuickPhone(e.target.value)}
                      />
                    </div>

                    {heroForm.error && <p className="form-error form-error-light" role="alert">{heroForm.error}</p>}
                    <button className="button button-gold" style={{ width: '100%', marginTop: '8px' }} type="submit" disabled={heroForm.sending}>
                      {heroForm.sending ? 'Sending…' : <>Check Free Eligibility <Icon name="arrow" size={16} /></>}
                    </button>

                    <div className="quick-guarantee">
                      <Icon name="shield" size={14} />
                      <span>Zero fee · Safe &amp; encrypted · No credit score drop</span>
                    </div>
                  </form>
                )}
                </div>
              </div>

              <div className="hero-bottom">
                <span>Clarity for today. Confidence for what’s next.</span>
                <span className="scroll-cue">SCROLL TO EXPLORE ↓</span>
              </div>
            </section>

            {/* Live CountUp Trust Strip */}
            <TrustStrip />

            {/* Continuous Marquee of Bank Partners */}
            <PartnerMarquee />

            {/* Why Parker's Feature Section */}
            <WhyChooseSection />

            {/* Products & Solutions Suite */}
            <section className="products section-pad" id="products">
              <div className="section-heading">
                <div>
                  <div className="eyebrow"><span></span> TAILORED FINANCING OPTIONS</div>
                  <h2>Financial Solutions for <em>Every Next Step</em></h2>
                </div>
                <p>
                  Whether purchasing a new home, expanding commercial operations, or protecting family health, Parker’s connects you with the right lender.
                </p>
              </div>

              {/* 4-Step Loan Journey */}
              <ProductFlow />

              <ProductShowcase go={go} />
            </section>

            {/* Interactive EMI Calculator */}
            <div id="emi-calc">
              <EmiCalculator />
            </div>

            {/* Testimonials Swiper Carousel */}
            <TestimonialsSection />

            {/* Pan India Presence Map */}
            <PresenceMap />

            {/* Useful Resources & Social Media Section (Axis Max Style) */}
            <UsefulResourcesSection go={go} />

            {/* Channel Partner / DSA Banner */}
            <section className="dsa-banner" id="dsa">
              <div className="dsa-pattern"></div>
              <div className="dsa-inner">
                <div>
                  <div className="eyebrow eyebrow-light"><span></span> EARN WITH INDIA’S PREMIER NETWORK</div>
                  <h2>Partner as a DSA with <em>Parker’s</em></h2>
                  <p>
                    Scale your direct selling business with access to {site.stats.partnerBanks}+ banks, high-volume payout slabs, dedicated CRM file tracking, and transparent payouts.
                  </p>
                </div>
                <a href="#contact" className="button button-gold">
                  Become a DSA Partner <Icon name="arrow" size={17} />
                </a>
              </div>
            </section>

            {/* Contact & Lead Capture Section */}
            <section className="contact" id="contact">
              <div className="contact-card">
                <div className="contact-copy">
                  <div className="eyebrow eyebrow-light"><span></span> LET’S CONNECT</div>
                  <h2>Your next step begins with <em>a conversation.</em></h2>
                  <p>Tell us what you need. Our loan and insurance specialists will provide impartial guidance and compare the best market rates.</p>

                  <a className="contact-phone" href={telHref(site.phone)}>
                    <span><Icon name="phone" size={20} /></span>
                    {site.phone}
                  </a>
                  <a className="contact-mail" href={`mailto:${site.email}`}>
                    {site.email}
                  </a>
                </div>

                <form className="contact-form" onSubmit={homeForm.onSubmit}>
                  <div className="form-title">
                    {homeForm.status === 'sent' ? 'Request Dispatched' : 'Request Callback'}
                    <span>★</span>
                  </div>
                  {homeForm.status === 'sent' ? (
                    <div className="form-success">
                      <span><Icon name="check" size={24} /></span>
                      <b>We Have Received Your Request!</b>
                      <p>A senior advisor from our team will call you shortly to discuss your requirement.</p>
                      <button className="button button-gold" type="button" onClick={homeForm.reset}>Send Another Request</button>
                    </div>
                  ) : (
                    <>
                      <label>
                        Your Name
                        <input name="name" required autoComplete="name" placeholder="Enter your full name" />
                      </label>
                      <label>
                        Phone Number
                        <input name="phone" required type="tel" inputMode="numeric" autoComplete="tel" placeholder="10-digit mobile number" />
                      </label>
                      <label>
                        I Am Interested In
                        <select name="product" required defaultValue="">
                          <option value="" disabled>Select financial product</option>
                          <option>Home Loan</option>
                          <option>Personal Loan</option>
                          <option>Business Loan</option>
                          <option>Loan Against Property</option>
                          <option>Lease Rental Discounting (LRD)</option>
                          <option>Insurance Solutions</option>
                          <option>Become a DSA Partner</option>
                        </select>
                      </label>
                      {homeForm.error && <p className="form-error" role="alert">{homeForm.error}</p>}
                      <button className="button button-gold" type="submit" disabled={homeForm.sending}>
                        {homeForm.sending ? 'Sending…' : <>Request a Call Back <Icon name="arrow" size={17} /></>}
                      </button>
                      <small style={{ color: 'var(--muted)', fontSize: '11px' }}>
                        100% confidential. No charges. No impact on credit score.
                      </small>
                    </>
                  )}
                </form>
              </div>
            </section>

            {/* Partner showcase: Banks & NBFCs / Insurance tabs */}
            <PartnerShowcase />
          </>
        ) : (
          <InnerPage page={categorySlug} go={go} />
        )}
      </main>

      {/* Floating WhatsApp Quick Action Button */}
      <a
        className="whatsapp-float"
        href={whatsappHref(site.whatsapp, "Hello Parker's Consultings, I would like to inquire about loan options.")}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with Parker's on WhatsApp"
        title="Chat with us on WhatsApp"
      >
        <Icon name="whatsapp" size={32} />
      </a>

      {/* Parker's Luxury Fintech Footer (Deep Blue Background with Loan & Insurance Columns) */}
      <footer className="site-footer">
        <div className="footer-main-container">
          <div className="footer-cols-grid">
            {/* Column 1: Company Profile, Social Icons, and Group of Companies */}
            <div className="footer-col footer-col-company">
              <h2 className="footer-brand-title notranslate" translate="no">PARKER’S CONSULTING &amp; VENTURES PRIVATE LIMITED</h2>
              <p className="footer-company-desc">
                We are one of the Largest Corporate DSA and Fastest Loan Distribution Company in India.
              </p>
              
              <div className="footer-social-icons">
                <SocialLinks site={site} variant="footer" />
              </div>

              <div className="footer-group-wrap">
                <b>GROUP OF COMPANIES</b>
                <ul className="footer-group-list">
                  {(site.groupCompanies || []).map((c) => (
                    <li key={c.name}>{c.url ? <a href={c.url} target="_blank" rel="noopener noreferrer">{c.name}</a> : c.name}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Column 2: Loan Services */}
            <div className="footer-col footer-col-loans">
              <h2 className="footer-heading">LOAN SERVICES</h2>
              <ul className="footer-links-list">
                {FOOTER_LOANS.map((slug) => loanProducts.find((p) => p.slug === slug)).filter(Boolean).map((p) => (
                  <li key={p.slug}><a href={p.slug} onClick={go(p.slug)}>{p.name}</a></li>
                ))}
                <li className="footer-view-all"><a href="/loan" onClick={go('/loan')}>View all loans →</a></li>
              </ul>
            </div>

            {/* Column 3: Insurance Services (Properly Formatted) */}
            <div className="footer-col footer-col-insurance">
              <h2 className="footer-heading">INSURANCE SERVICES</h2>
              <ul className="footer-links-list">
                {coverProducts.filter((p) => FOOTER_INSURANCE.includes(p.slug)).map((p) => (
                  <li key={p.slug}><a href={p.slug} onClick={go(p.slug)}>{p.name}</a></li>
                ))}
                <li className="footer-view-all"><a href="/insurance" onClick={go('/insurance')}>View all insurance →</a></li>
              </ul>
            </div>

            {/* Column 4: Contact Info */}
            <div className="footer-col footer-col-contact">
              <h2 className="footer-heading">CONTACT INFO</h2>
              <ul className="footer-contact-list">
                <li>
                  <span className="contact-icon"><Icon name="pin" size={18} /></span>
                  <span className="contact-info-text">
                    {site.address}
                  </span>
                </li>
                <li>
                  <span className="contact-icon"><Icon name="phone" size={17} /></span>
                  <span className="contact-info-text">
                    <a href={telHref(site.phone)}>{site.phone}</a>
                    {site.tollFree && <><br />Toll Free :- <a href={telHref(site.tollFree)}>{site.tollFree}</a></>}
                  </span>
                </li>
                <li>
                  <span className="contact-icon"><Icon name="mail" size={17} /></span>
                  <span className="contact-info-text">
                    <a href={`mailto:${site.email}`}>{site.email}</a>
                  </span>
                </li>
                <li>
                  <span className="contact-icon"><Icon name="whatsapp" size={17} /></span>
                  <span className="contact-info-text">
                    <a href={whatsappHref(site.whatsapp)} target="_blank" rel="noopener noreferrer">{site.whatsapp}</a>
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Bar with Copyright */}
        <div className="footer-bottom-bar">
          <div className="footer-bottom-inner">
            <p>© {new Date().getFullYear()} Parker’s Consulting &amp; Ventures Private Limited. All Rights Reserved.</p>
            <nav className="footer-legal" aria-label="Legal">
              <a href="/privacy-policy" onClick={go('/privacy-policy')}>Privacy Policy</a>
              <a href="/grievance-redressal-mechanism" onClick={go('/grievance-redressal-mechanism')}>Grievance Redressal</a>
              <a href="/emi-calculator" onClick={go('/emi-calculator')}>EMI Calculator</a>
              <a href="/gallery" onClick={go('/gallery')}>Gallery</a>
            </nav>
            <span>We do not charge borrowers for any advisory services. <a href="/contact" onClick={go('/contact')}>Talk to our advisors</a></span>
          </div>
        </div>
      </footer>
    </CatalogContext.Provider>
    </SiteContext.Provider>
  )
}

export default App
