// Fetch wrapper for the admin API. Sends the session cookie and the anti-CSRF header the server requires.
const BASE = `${(import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')}/api/admin`

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

export async function api(path, { method = 'GET', body, form } = {}) {
  const headers = { 'X-Requested-With': 'parkers-admin', Accept: 'application/json' }
  let payload
  if (form) payload = form
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }
  let res
  try {
    res = await fetch(`${BASE}${path}`, { method, headers, body: payload, credentials: 'include' })
  } catch {
    throw new ApiError('Cannot reach the server. Check your connection.', 0)
  }
  const data = res.headers.get('content-type')?.includes('application/json') ? await res.json() : null
  if (!res.ok) {
    if (res.status === 401 && path !== '/auth/login') window.dispatchEvent(new Event('admin:unauthorized'))
    throw new ApiError(data?.message || `Request failed (${res.status})`, res.status)
  }
  return data
}

export const exportUrl = (params) => `${BASE}/leads/export.csv?${new URLSearchParams(params)}`

export const fmtDateTime = (d) =>
  d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—'
export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—')

export const STATUS_LABELS = {
  new: 'New',
  contacted: 'Contacted',
  in_progress: 'In progress',
  converted: 'Converted',
  closed: 'Closed',
  spam: 'Spam',
}

export const SOURCE_LABELS = {
  'eligibility-popup': 'Eligibility pop-up',
  'hero-quick-check': 'Home hero form',
  'home-contact': 'Home contact form',
  'contact-page': 'Contact page',
  'dsa-page': 'DSA partner application',
  'product-page': 'Loan / insurance page',
  'admin-test': 'Admin test',
  website: 'Website',
}
