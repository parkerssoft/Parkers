import { trackLead } from './analytics.js'

// Client for the Parker's website backend.
// By default the API is on the same domain (the Node server serves both). Set VITE_API_URL only if the
// API lives on a different domain, e.g. https://api.parkersconsultings.com
const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')
const UTM_KEY = 'parkers-utm'

// Remember campaign tags (utm_source/medium/campaign) from the landing URL for this browser session
try {
  const params = new URLSearchParams(window.location.search)
  const utm = Object.fromEntries(['utm_source', 'utm_medium', 'utm_campaign'].map((k) => [k, params.get(k)]).filter(([, v]) => v))
  if (Object.keys(utm).length) sessionStorage.setItem(UTM_KEY, JSON.stringify(utm))
  if (!sessionStorage.getItem('parkers-ref') && document.referrer && !document.referrer.startsWith(window.location.origin)) {
    sessionStorage.setItem('parkers-ref', document.referrer)
  }
} catch { /* storage unavailable: campaign tracking is best-effort */ }

function campaign() {
  try {
    return { ...JSON.parse(sessionStorage.getItem(UTM_KEY) || '{}'), referrer: sessionStorage.getItem('parkers-ref') || undefined }
  } catch {
    return {}
  }
}

export async function apiGet(path) {
  const res = await fetch(`${API_URL}${path}`, { headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error(`Request failed (${res.status})`)
  return res.json()
}

/**
 * Sends an enquiry / eligibility lead to the backend (stored in the admin portal and emailed to info@).
 * @param {{ name: string, phone: string, product?: string, city?: string, amount?: string, message?: string, email?: string, source: string }} lead
 */
export async function submitLead(lead) {
  const payload = { ...campaign(), ...lead, page: window.location.pathname }
  let res
  try {
    res = await fetch(`${API_URL}/api/leads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    })
  } catch {
    throw new Error('Could not reach our server. Please check your connection or call +91 83590 77000.')
  }
  if (!res.ok) {
    let message = 'Something went wrong. Please call us on +91 83590 77000.'
    try {
      const data = await res.json()
      if (data?.message) message = data.message
    } catch { /* non-JSON error */ }
    throw new Error(message)
  }
  trackLead({ source: lead.source, product: lead.product })
  return res.json()
}
