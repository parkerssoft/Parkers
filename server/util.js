import { marked } from 'marked'
import sanitizeHtml from 'sanitize-html'

export function slugify(text = '') {
  return String(text)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[’'"]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 180) || 'post'
}

/** Renders blog Markdown to sanitised HTML (no scripts, no inline event handlers). */
export function renderMarkdown(md = '') {
  const raw = marked.parse(String(md), { gfm: true, breaks: false })
  return sanitizeHtml(raw, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(['img', 'h1', 'h2', 'h3', 'h4', 'figure', 'figcaption']),
    allowedAttributes: {
      a: ['href', 'title', 'target', 'rel'],
      img: ['src', 'alt', 'title', 'width', 'height', 'loading'],
      '*': ['id'],
    },
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    transformTags: {
      a: (tagName, attribs) => {
        const external = /^https?:\/\//.test(attribs.href || '')
        return { tagName, attribs: external ? { ...attribs, target: '_blank', rel: 'noopener noreferrer' } : attribs }
      },
      img: (tagName, attribs) => ({ tagName, attribs: { ...attribs, loading: 'lazy' } }),
    },
  })
}

export function readMinutes(md = '') {
  const words = String(md).replace(/[#*_>`[\]()!-]/g, ' ').split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.round(words / 200))
}

/** Plain-text excerpt from Markdown. */
export function excerptFrom(md = '', length = 220) {
  const text = sanitizeHtml(marked.parse(String(md)), { allowedTags: [], allowedAttributes: {} }).replace(/\s+/g, ' ').trim()
  return text.length > length ? `${text.slice(0, length - 1).trimEnd()}…` : text
}

// Visitor IP as resolved by Express from TRUST_PROXY (a raw X-Forwarded-For value could be faked)
export const clientIp = (req) => req.ip || req.socket.remoteAddress || null

export const escapeHtml = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
