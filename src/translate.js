// Visitor language menu. Uses Google's free website translator, which is loaded from Google only
// after a visitor picks a language (or comes back with one chosen), so it adds nothing to the site's
// own download. Switched on/off in /admin → Website settings.

export const LANGUAGES = [
  ['en', 'English'],
  ['hi', 'हिन्दी (Hindi)'],
  ['mr', 'मराठी (Marathi)'],
  ['gu', 'ગુજરાતી (Gujarati)'],
  ['bn', 'বাংলা (Bengali)'],
  ['pa', 'ਪੰਜਾਬੀ (Punjabi)'],
  ['ta', 'தமிழ் (Tamil)'],
  ['te', 'తెలుగు (Telugu)'],
  ['kn', 'ಕನ್ನಡ (Kannada)'],
  ['ml', 'മലയാളം (Malayalam)'],
  ['or', 'ଓଡ଼ିଆ (Odia)'],
]

const SCRIPT = 'https://translate.google.com/translate_a/element.js?cb=__parkersTranslateInit'

/** The language the visitor chose earlier ('en' if none). Google keeps it in the googtrans cookie. */
export function currentLanguage() {
  const m = document.cookie.match(/(?:^|;\s*)googtrans=\/en\/([a-z-]+)/i)
  return m && LANGUAGES.some(([code]) => code === m[1]) ? m[1] : 'en'
}

// Google stores its cookie for the host and also for parent domains (on api.parkersconsultings.com
// it writes .api.parkersconsultings.com and .parkersconsultings.com). A copy left behind brings the
// old language back after a reload, so clear every level first, then save the new choice once.
function setLanguageCookie(code) {
  const parts = location.hostname.split('.')
  const domains = ['']
  for (let i = 0; i < parts.length; i++) {
    const d = parts.slice(i).join('.')
    domains.push(d, `.${d}`)
  }
  for (const d of domains) {
    document.cookie = `googtrans=; path=/${d ? `; domain=${d}` : ''}; expires=Thu, 01 Jan 1970 00:00:00 GMT`
  }
  if (code !== 'en') document.cookie = `googtrans=/en/${code}; path=/`
}

// The translator swaps page text for its own <font> elements. When React later removes or moves
// that text it would throw and blank the page; these guards make such calls harmless instead.
let patched = false
function guardDomAgainstTranslator() {
  if (patched || typeof Node !== 'function') return
  patched = true
  const removeChild = Node.prototype.removeChild
  Node.prototype.removeChild = function (child) {
    if (child.parentNode !== this) return child
    return removeChild.call(this, child)
  }
  const insertBefore = Node.prototype.insertBefore
  Node.prototype.insertBefore = function (node, ref) {
    if (ref && ref.parentNode !== this) return insertBefore.call(this, node, null)
    return insertBefore.call(this, node, ref)
  }
}

// The company name stays in English in every language: each "Parker’s …" in the page text is
// wrapped in a translate="no" span before Google sees it, and again in content that appears later.
const BRAND = /Parker[’'`]s(?: Consulting (?:&|and) Ventures(?: (?:Private|Pvt\.?) (?:Limited|Ltd\.?))?)?/gi
const HAS_BRAND = new RegExp(BRAND.source, 'i') // no /g: .test() must not remember its last position
const SKIP = 'script,style,textarea,input,select,option,[translate="no"],.notranslate'

function protectBrandIn(root) {
  if (root.nodeType === Node.TEXT_NODE) root = root.parentNode
  if (!root || root.nodeType !== Node.ELEMENT_NODE || root.closest(SKIP)) return
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (HAS_BRAND.test(n.nodeValue) && !n.parentNode.closest(SKIP) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
  })
  const nodes = []
  while (walker.nextNode()) nodes.push(walker.currentNode)
  for (const node of nodes) {
    // React keeps a reference to `node`, so it keeps the text before the first name; the rest goes after it
    const text = node.nodeValue
    const parts = []
    let last = 0
    for (const m of text.matchAll(BRAND)) {
      parts.push(text.slice(last, m.index), m[0])
      last = m.index + m[0].length
    }
    parts.push(text.slice(last))
    node.nodeValue = parts[0]
    let after = node
    for (let i = 1; i < parts.length; i++) {
      if (!parts[i]) continue
      let el
      if (i % 2) {
        el = document.createElement('span')
        el.className = 'notranslate brand-keep'
        el.setAttribute('translate', 'no')
        el.textContent = parts[i]
      } else el = document.createTextNode(parts[i])
      after.parentNode.insertBefore(el, after.nextSibling)
      after = el
    }
  }
}

let brandObserver = null
function keepBrandInEnglish() {
  if (brandObserver) return
  protectBrandIn(document.body)
  brandObserver = new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === 'characterData') protectBrandIn(r.target)
      else r.addedNodes.forEach((n) => protectBrandIn(n))
    }
  })
  brandObserver.observe(document.body, { childList: true, subtree: true, characterData: true })

  // Browser tab title: keep the English title (it is mostly the company name)
  let englishTitle = document.title
  const titleEl = document.querySelector('title')
  if (titleEl) {
    new MutationObserver(() => {
      if (/[ऀ-෿]/.test(document.title)) { if (document.title !== englishTitle) document.title = englishTitle }
      else englishTitle = document.title
    }).observe(titleEl, { childList: true, characterData: true, subtree: true })
  }
}

let loading = null
function loadTranslator() {
  if (loading) return loading
  guardDomAgainstTranslator()
  keepBrandInEnglish()
  loading = new Promise((resolve, reject) => {
    const holder = document.createElement('div')
    holder.id = 'google-translate-holder'
    holder.setAttribute('aria-hidden', 'true')
    document.body.appendChild(holder)
    window.__parkersTranslateInit = () => {
      new window.google.translate.TranslateElement(
        { pageLanguage: 'en', includedLanguages: LANGUAGES.slice(1).map(([c]) => c).join(','), autoDisplay: false },
        holder.id,
      )
      resolve()
    }
    const s = document.createElement('script')
    s.src = SCRIPT
    s.async = true
    s.onerror = () => { loading = null; reject(new Error('Translation is not available right now.')) }
    document.head.appendChild(s)
  })
  return loading
}

// Google's hidden language <select>, which appears shortly after the translator starts
async function googleSelect() {
  for (let i = 0; i < 50; i++) {
    const el = document.querySelector('#google-translate-holder select.goog-te-combo')
    if (el && el.options.length > 1) return el
    await new Promise((r) => setTimeout(r, 100))
  }
  return null
}

/** Translates the page into `code`; 'en' restores the original text. */
export async function applyLanguage(code) {
  window.dispatchEvent(new CustomEvent('site-language', { detail: code }))
  if (code === 'en') {
    setLanguageCookie('en')
    if (loading) location.reload() // only a reload brings back the untouched English page
    return
  }
  setLanguageCookie(code)
  await loadTranslator()
  const select = await googleSelect()
  if (select && select.value !== code) {
    select.value = code
    select.dispatchEvent(new Event('change'))
  }
}

/** On page load: resume the visitor's language, or forget it if the menu was switched off. */
export function resumeLanguage(enabled) {
  const code = currentLanguage()
  if (code === 'en') return
  if (enabled) applyLanguage(code).catch(() => {})
  else {
    setLanguageCookie('en')
    window.dispatchEvent(new CustomEvent('site-language', { detail: 'en' }))
  }
}
