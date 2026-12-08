// Leadership team and group companies. Used to seed the database and as a fallback when the API is
// unavailable. Manage them from /admin → Leadership & Companies.
export const defaultTeam = [
  { name: 'Mr. Pankaj Shukla', designation: 'Founder & Managing Director', bio: 'Leads overall corporate vision, institutional bank negotiations, and nationwide business scaling.', tag: 'Executive Board', spotlight: true },
  { name: 'Mrs. Kshama Shukla', designation: 'Director', bio: 'Oversees corporate compliance, legal governance, partner relations, and institutional affairs.', tag: 'Board of Directors' },
  { name: 'Mr. Sahdev Bhavsar', designation: 'Director & Head of Operations', bio: 'Heads loan credit operations, bank document appraisal, and fast-track disbursal workflows.', tag: 'Operations' },
  { name: 'Mr. Tariq Parvez', designation: 'Director & Risk Head', bio: 'Directs financial risk assessment, bank policy compliance, and retail credit underwriting.', tag: 'Risk & Underwriting' },
  { name: 'Mr. Anurag Nigam', designation: 'Director & Alliances', bio: 'Manages strategic partnerships and institutional alliances with 150+ leading private & PSU banks.', tag: 'Banking Alliances' },
  { name: 'Mr. Shardendu Gangwar', designation: 'Director & Platform Head', bio: 'Architects digital distribution portals, CRM lead infrastructure, and real-time loan tracking.', tag: 'Fintech & CRM' },
  { name: 'Mr. Manoj Mishra', designation: 'Director & Retail Head', bio: 'Expands retail branch distribution, regional cluster development, and channel partner networks.', tag: 'Retail Distribution' },
]

export const defaultGroupCompanies = [
  { name: 'Aadrika Information Services Pvt. Ltd.', url: '' },
  { name: 'Finance Solution Services', url: '' },
]

/** Initials for an avatar without a photo: "Mr. Pankaj Shukla" → "PS". */
export function initialsOf(name = '') {
  const words = name.replace(/^(mr|mrs|ms|dr|shri|smt)\.?\s+/i, '').split(/\s+/).filter(Boolean)
  return ((words[0]?.[0] || '') + (words.length > 1 ? words[words.length - 1][0] : '')).toUpperCase()
}
