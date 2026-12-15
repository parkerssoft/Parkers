// Leadership team and group companies. Used to seed the database and as a fallback when the API is
// unavailable. Manage them from /admin → Leadership & Companies.
export const defaultTeam = [
  { name: 'Mr. Pankaj Shukla', designation: 'Founder & Managing Director', bio: 'Leads overall corporate vision, institutional bank negotiations, and nationwide business scaling.', category: 'founder', spotlight: true },
  { name: 'Mrs. Kshama Shukla', designation: 'Director', bio: 'Oversees corporate compliance, legal governance, partner relations, and institutional affairs.', category: 'founder' },
  { name: 'Mr. Sahdev Bhavsar', designation: 'Director & Head of Operations', bio: 'Heads loan credit operations, bank document appraisal, and fast-track disbursal workflows.', category: 'leader' },
  { name: 'Mr. Tariq Parvez', designation: 'Director & Risk Head', bio: 'Directs financial risk assessment, bank policy compliance, and retail credit underwriting.', category: 'leader' },
  { name: 'Mr. Anurag Nigam', designation: 'Director & Alliances', bio: 'Manages strategic partnerships and institutional alliances with 250+ leading private & PSU banks.', category: 'core' },
  { name: 'Mr. Shardendu Gangwar', designation: 'Director & Platform Head', bio: 'Architects digital distribution portals, CRM lead infrastructure, and real-time loan tracking.', category: 'leader' },
  { name: 'Mr. Manoj Mishra', designation: 'Director & Retail Head', bio: 'Expands retail branch distribution, regional cluster development, and channel partner networks.', category: 'core' },
]

/** The sections of the leadership page, in display order. */
export const teamSections = [
  { id: 'founder', title: 'Founders' },
  { id: 'core', title: 'Core Committee' },
  { id: 'leader', title: 'Key Leaders' },
]

// Who belonged where when the sections were introduced, in display order. Only used to sort people who have
// no section yet (database upgrade, or an API that has not been upgraded); after that the admin portal decides.
const FIRST_SECTIONS = {
  founder: [/pankaj.*shukla/i, /kshama.*shukla/i],
  core: [/anurag nigam/i, /sapan ghugre/i, /manoj mishra/i, /krishnakant/i, /rajesh krishnan/i],
}

/** Section (and place in it) for someone saved before sections existed. */
export function firstSection(name = '') {
  for (const [category, people] of Object.entries(FIRST_SECTIONS)) {
    const place = people.findIndex((p) => p.test(name))
    if (place !== -1) return { category, place }
  }
  return { category: 'leader', place: 0 }
}

/** Team split into sections: [{ id, title, members }]. Keeps the given order inside each section. */
export function groupTeam(team) {
  const placed = team.map((m) => (m.category ? { m, category: m.category, place: 0 } : { m, ...firstSection(m.name) }))
  return teamSections.map((s) => ({
    ...s,
    members: placed.filter((p) => p.category === s.id).sort((a, b) => a.place - b.place).map((p) => p.m),
  }))
}

export const defaultGroupCompanies = [
  { name: 'Aadrika Information Services Pvt. Ltd.', url: '' },
  { name: 'Finance Solution Services', url: '' },
]

/** Initials for an avatar without a photo: "Mr. Pankaj Shukla" → "PS". */
export function initialsOf(name = '') {
  const words = name.replace(/^(mr|mrs|ms|dr|shri|smt)\.?\s+/i, '').split(/\s+/).filter(Boolean)
  return ((words[0]?.[0] || '') + (words.length > 1 ? words[words.length - 1][0] : '')).toUpperCase()
}
