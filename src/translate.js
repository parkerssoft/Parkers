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

// Google may store the cookie for the host and for the parent domain: write (or clear) every copy
function setLanguageCookie(code) {
  const host = location.hostname
  const domains = ['', host, `.${host.replace(/^www\./, '')}`]
  const value = code === 'en' ? '; expires=Thu, 01 Jan 1970 00:00:00 GMT' : ''
  for (const d of domains) {
    document.cookie = `googtrans=${code === 'en' ? '' : `/en/${code}`}; path=/${d ? `; domain=${d}` : ''}${value}`
  }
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

let loading = null
function loadTranslator() {
  if (loading) return loading
  guardDomAgainstTranslator()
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
