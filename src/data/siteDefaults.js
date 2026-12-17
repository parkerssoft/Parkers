import { defaultGroupCompanies } from './teamDefaults.js'

// Website-wide settings: top bar, contact details, social links and the Live Update strip.
// These defaults apply until an admin saves changes in /admin → Website settings.
export const defaultSiteSettings = {
  topBadge: '★ ESTD. 2004',
  topTagline: 'India’s Premier Financial Advisory & Loan Distribution Network',
  phone: '+91 83590 77000',
  tollFree: '1800 1200 130',
  email: 'info@parkersconsultings.com',
  whatsapp: '+91 83590 77000',
  address: '254, 256, 306, 307, 308, 407, 410 Apollo Square, Race Course Road, Janjeerwala Square, Indore-452003 (M.P.)',
  social: {
    youtube: 'https://www.youtube.com/@ParkersConsulting',
    linkedin: 'https://www.linkedin.com/company/parkers-consulting-ventures-private-limited-official/',
    instagram: 'https://www.instagram.com/parkers_consultings/',
    facebook: 'https://www.facebook.com/parkersheadoffice/',
    x: 'https://x.com/InfoParkerscon1',
  },
  liveUpdate: {
    enabled: true,
    ctaText: 'Check Rate',
  },
  // Company figures shown across the website (home, About Us, map, DSA pages). Shown with a '+' suffix.
  stats: {
    foundedYear: 2004,
    years: 20,
    cities: 250,
    states: 20,
    branches: 100,
    partnerBanks: 150,
    insurancePartners: 20,
    rating: '4.9',
    borrowers: '50,000',
    dsaPartners: '5,000',
  },
  // Managing Director spotlight on About Us (photo, name and designation come from the team member marked 'spotlight')
  mdMessage: {
    quote: 'When we laid the foundation of our advisory services, we observed that borrowers were often forced to navigate fragmented bank branches, obscure charges, and steep interest spreads. We envisioned an institution where every borrower receives white-glove, doorstep consultation, transparent multi-bank comparisons, and pre-negotiated corporate rates — completely free of cost. Today, Parker’s stands as a testament to that vision. As India moves rapidly toward a $5 Trillion economy, our mission is to ensure that no aspiring homeowner, student, or entrepreneur is held back by lack of structured credit.',
    credentials: [
      '20+ Years in Retail Lending & Corporate Debt',
      'Industry Mentor & Guest Faculty at Top Institutes (NMIMS)',
      'Champion of 0-Fee Borrower Advisory',
    ],
  },
  // Zonal offices listed after the corporate office in the "Our presence" section (Home and About Us)
  zonalOffices: [
    { city: 'Mumbai', address: 'The Summit Business Park, Office No 926, Behind Guru Nanak Petrol Pump, Western Express Highway, Andheri East, Mumbai - 400069' },
    { city: 'Delhi', address: 'B-338, 3rd Floor, Pacific Business Park, Sahibabad, Ghaziabad, Uttar Pradesh - 201010' },
  ],
  // Footer "Group of Companies" list
  groupCompanies: defaultGroupCompanies,
  // Language menu in the top bar / header (switched on/off in /admin → Website settings)
  showLanguage: true,
  // Branch directory on the DSA page (switched on/off in /admin → Branches)
  showBranches: true,
  // Home page "Useful Resources & Social Media" tabs shown on the website
  resourceTabs: {
    video: true,
    posts: true,
    articles: true,
    calculators: true,
    gallery: true,
  },
}

/** Merges saved settings over the defaults (so newly added fields always have a value). */
export function mergeSiteSettings(saved = {}) {
  const d = defaultSiteSettings
  return {
    ...d,
    ...saved,
    social: { ...d.social, ...(saved.social || {}) },
    liveUpdate: { ...d.liveUpdate, ...(saved.liveUpdate || {}) },
    resourceTabs: { ...d.resourceTabs, ...(saved.resourceTabs || {}) },
    stats: { ...d.stats, ...(saved.stats || {}) },
    mdMessage: { ...d.mdMessage, ...(saved.mdMessage || {}) },
  }
}

/** tel: link value (digits and leading +). */
export const telHref = (phone = '') => `tel:${String(phone).replace(/[^\d+]/g, '')}`

/** wa.me link: digits only, Indian numbers get the 91 country code. */
export function whatsappHref(number = '', text = '') {
  let digits = String(number).replace(/\D/g, '')
  if (digits.length === 10) digits = `91${digits}`
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}`
}
