// Website analytics & ad conversion tracking.
//   Google Analytics 4: VITE_GA4_ID (defaults to the GA4 property already used on the live site)
//   Google Ads (optional): VITE_GOOGLE_ADS_ID=AW-XXXXXXXXX and VITE_GOOGLE_ADS_LEAD_LABEL=xxxxxxxx
//   Meta (Facebook/Instagram) Pixel (optional): VITE_META_PIXEL_ID=123456789012345
// Nothing loads on localhost (unless VITE_ANALYTICS_DEBUG=true) or in the admin portal.
const env = import.meta.env
const GA4_ID = env.VITE_GA4_ID ?? 'G-S8XLVPTPV0'
const ADS_ID = env.VITE_GOOGLE_ADS_ID || ''
const ADS_LEAD_LABEL = env.VITE_GOOGLE_ADS_LEAD_LABEL || ''
const PIXEL_ID = env.VITE_META_PIXEL_ID || ''

const isLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname)
const enabled = (!isLocal || env.VITE_ANALYTICS_DEBUG === 'true') && !window.location.pathname.startsWith('/admin')

let started = false

function loadScript(src) {
  const s = document.createElement('script')
  s.async = true
  s.src = src
  document.head.appendChild(s)
}

export function initAnalytics() {
  if (!enabled || started) return
  started = true

  if (GA4_ID || ADS_ID) {
    window.dataLayer = window.dataLayer || []
    window.gtag = function gtag() {
      window.dataLayer.push(arguments) // gtag.js expects the arguments object
    }
    window.gtag('js', new Date())
    // Page views are sent manually on each route change (single-page app)
    if (GA4_ID) window.gtag('config', GA4_ID, { send_page_view: false })
    if (ADS_ID) window.gtag('config', ADS_ID)
    loadScript(`https://www.googletagmanager.com/gtag/js?id=${GA4_ID || ADS_ID}`)
  }

  if (PIXEL_ID) {
    /* Meta Pixel base code */
    const fbq = function fbq() {
      fbq.callMethod ? fbq.callMethod.apply(fbq, arguments) : fbq.queue.push(arguments)
    }
    fbq.push = fbq
    fbq.loaded = true
    fbq.version = '2.0'
    fbq.queue = []
    window.fbq = window.fbq || fbq
    window._fbq = window._fbq || window.fbq
    loadScript('https://connect.facebook.net/en_US/fbevents.js')
    window.fbq('init', PIXEL_ID)
  }
}

// Our own visitor counter (Admin → Dashboard). A random ID kept in this browser tells repeat visits apart;
// nothing personal is sent. Off on localhost and in the admin portal, like the rest of this file.
const API_URL = (env.VITE_API_URL ?? '').replace(/\/$/, '')
function visitorId() {
  try {
    let id = localStorage.getItem('parkers-vid')
    if (!id || !/^[A-Za-z0-9_-]{16,40}$/.test(id)) {
      const bytes = crypto.getRandomValues(new Uint8Array(16))
      id = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
      localStorage.setItem('parkers-vid', id)
    }
    return id
  } catch {
    return null // storage blocked: not counted
  }
}

function countVisit(path) {
  if (!enabled || navigator.webdriver) return
  const vid = visitorId()
  if (!vid) return
  let utm = null
  let ref = null
  try {
    utm = JSON.parse(sessionStorage.getItem('parkers-utm') || '{}').utm_source || null
    ref = sessionStorage.getItem('parkers-ref')
  } catch { /* storage unavailable */ }
  const body = JSON.stringify({ vid, path, ref, utm, mobile: window.matchMedia('(max-width: 768px)').matches })
  const url = `${API_URL}/api/track`
  try {
    if (navigator.sendBeacon && navigator.sendBeacon(url, new Blob([body], { type: 'application/json' }))) return
    fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {})
  } catch { /* counting is best-effort */ }
}

/** Call after the page title/SEO tags have been updated for the new route. */
let lastPath = null
export function trackPageView(path) {
  // The page effect can run again for the same page (e.g. when the product list arrives): count it once
  if (path === lastPath) return
  lastPath = path
  countVisit(path)
  if (!started) return
  if (GA4_ID && window.gtag) {
    window.gtag('event', 'page_view', { page_path: path, page_location: window.location.href, page_title: document.title })
  }
  if (PIXEL_ID && window.fbq) window.fbq('track', 'PageView')
}

/** Conversion: a visitor submitted an enquiry form. Never sends personal data (name/phone) to ad platforms. */
export function trackLead({ source, product }) {
  if (!started) return
  if (window.gtag) {
    window.gtag('event', 'generate_lead', { form_source: source, product: product || 'Not specified' })
    if (ADS_ID && ADS_LEAD_LABEL) window.gtag('event', 'conversion', { send_to: `${ADS_ID}/${ADS_LEAD_LABEL}` })
  }
  if (PIXEL_ID && window.fbq) window.fbq('track', 'Lead', { content_name: product || 'Enquiry' })
}
