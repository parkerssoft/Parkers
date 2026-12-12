// Card copy for each product (short name, card description, features, tag, group).
// These are the defaults the database is seeded with; edit live products in the admin portal (Products).
// Products Catalog for Homepage Cards (no hard-coded rates or limits: offers depend on lender and profile)
export const loanProducts = [
  { name: 'Home Loan', slug: '/home-loan', desc: 'Buy, build or extend your home with offers from leading banks.', icon: 'home', features: ['Competitive rates', 'Long tenure'], tag: 'Most Popular', group: 'Property' },
  { name: 'Personal Loan', slug: '/personal-loan', desc: 'Collateral-free funds for weddings, travel, medical needs and more.', icon: 'user', features: ['No collateral', 'Quick approval'], tag: 'Fast Sanction', group: 'Personal' },
  { name: 'Business Loan', slug: '/business-loan', desc: 'Secured and unsecured growth capital for MSMEs and SMEs.', icon: 'briefcase', features: ['MSME focused', 'Flexible repayment'], tag: 'Growth Capital', group: 'Business' },
  { name: 'Loan Against Property', slug: '/loan-against-property', desc: 'Unlock the value of your residential or commercial property.', icon: 'home', features: ['Lower cost', 'Long tenure'], tag: 'High Value', group: 'Property' },
  { name: 'Lease Rental Discounting', slug: '/lease-rental-discounting', desc: 'Borrow against the rent your leased commercial property earns.', icon: 'briefcase', features: ['Repaid from rent', 'You keep the property'], tag: 'For Landlords', group: 'Property' },
  { name: 'Education Loan', slug: '/education-loan', desc: 'Fund higher studies in India or abroad, with moratorium options.', icon: 'user', features: ['India & abroad', 'Tax benefit'], tag: 'Future Ready', group: 'Personal' },
  { name: 'Car Loan', slug: '/car-loan', desc: 'Finance for new and pre-owned cars with quick processing.', icon: 'car', features: ['New & used cars', 'Quick processing'], tag: 'Quick Disbursal', group: 'Personal' },
  { name: 'Machinery Loan', slug: '/machinery-loan', desc: 'Finance industrial, medical and commercial equipment.', icon: 'briefcase', features: ['Asset-backed', 'Structured EMIs'], tag: 'Tailored', group: 'Business' },
  { name: 'Working Capital', slug: '/working-capital', desc: 'Cash credit, overdraft and bill discounting for smooth cash flow.', icon: 'briefcase', features: ['Pay on usage', 'Renewable limits'], tag: 'Flexible', group: 'Business' },
  { name: 'OD / CC / DOD', slug: '/od-cc-dod', desc: 'Overdraft, cash credit and demand overdraft limits: pay interest only on what you use.', icon: 'percent', features: ['Interest on usage', 'Revolving limit'], tag: 'Business Limits', group: 'Business' },
  { name: 'Loan Balance Transfer', slug: '/loan-balance-transfer', desc: 'Move your loan to a better offer and lower your EMI.', icon: 'percent', features: ['Lower EMI', 'Top-up option'], tag: 'Save More', group: 'Property' },
]


export const coverProducts = [
  { name: 'Health Insurance', slug: '/health-insurance', desc: 'Cashless hospitalisation cover for you, your family and parents.', icon: 'heart', features: ['Cashless claims', 'Family floater'], tag: 'Tax Saving', group: 'Health & Accident' },
  { name: 'Group Mediclaim (GMC)', slug: '/group-mediclaim', desc: 'Employer health cover for employees and their families.', icon: 'heart', features: ['Employee benefit', 'Cashless claims'], tag: 'For Employers', group: 'Health & Accident' },
  { name: 'Group Personal Accident (GPA)', slug: '/group-personal-accident', desc: 'Accident cover for employees: death, disability and injury.', icon: 'shield', features: ['24x7 cover', 'Employee benefit'], tag: 'For Employers', group: 'Health & Accident' },
  { name: 'AD & AMR Plan', slug: '/accident-insurance', desc: 'Accidental death cover plus reimbursement of accident medical bills.', icon: 'shield', features: ['Accidental death', 'Medical reimbursement'], tag: 'Accident Cover', group: 'Health & Accident' },
  { name: 'Travel Insurance', slug: '/travel-insurance', desc: 'Medical, baggage and trip cover for travel abroad.', icon: 'heart', features: ['Medical abroad', 'Visa ready'], tag: 'Worldwide', group: 'Health & Accident' },
  { name: 'Term Life Insurance', slug: '/term-life-insurance', desc: 'High life cover to secure your family’s future.', icon: 'shield', features: ['High cover', 'Riders available'], tag: 'Essential', group: 'Life' },
  { name: 'Traditional Life Plans', slug: '/traditional-life-plans', desc: 'Savings-linked life insurance with guaranteed and bonus benefits.', icon: 'award', features: ['Life cover', 'Savings'], tag: 'Long-term Goals', group: 'Life' },
  { name: 'Loan Protector Insurance', slug: '/loan-protector-insurance', desc: 'Go Digit Loan Protector: clears your loan if the unexpected happens.', icon: 'percent', features: ['Protects family', 'Linked to your loan'], tag: 'Go Digit', group: 'Life' },
  { name: 'Motor Insurance', slug: '/motor-insurance', desc: 'Car, bike and commercial vehicle cover with zero-dep add-ons.', icon: 'car', features: ['Zero-dep add-on', 'Quick renewal'], tag: 'Cashless Garages', group: 'Business & Assets' },
  { name: 'Fire Insurance', slug: '/fire-insurance', desc: 'Fire and allied perils cover for buildings, machinery and contents.', icon: 'briefcase', features: ['Fire & allied perils', 'Business & home'], tag: 'Asset Safety', group: 'Business & Assets' },
  { name: 'Property Insurance', slug: '/property-insurance', desc: 'Protect your home, office or factory building and its contents.', icon: 'home', features: ['Building & contents', 'Natural calamities'], tag: 'Home & Office', group: 'Business & Assets' },
  { name: 'Stock Insurance', slug: '/stock-insurance', desc: 'Cover for inventory and goods against fire, burglary and more.', icon: 'briefcase', features: ['Inventory cover', 'Declaration policy'], tag: 'For Traders', group: 'Business & Assets' },
  { name: 'Commercial Insurance', slug: '/commercial-insurance', desc: 'SME package, marine transit and liability cover for businesses.', icon: 'briefcase', features: ['SME package', 'Transit cover'], tag: 'For Business', group: 'Business & Assets' },
]
