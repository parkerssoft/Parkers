// Legal pages. Have any change reviewed by the company's legal / compliance team before publishing.
const COMPANY = 'Parkers Consultings & Ventures Pvt Ltd'
const ADDRESS = '254, 256, 306, 307, 308, 407, 410 Apollo Square, Race Course Road, Janjeerwala Square, Indore – 452003 (M.P.)'

export const GRIEVANCE_OFFICER = {
  name: 'Mr. K.K. Sharma',
  email: 'kk.sharma@parkersconsultings.com',
  phone: '1800 1200 130',
  address: ADDRESS,
}

export const legalPages = {
  'privacy-policy': {
    title: 'Privacy Policy',
    lede: 'How Parker’s collects, uses, shares and protects your personal information.',
    updated: '30 November 2026',
    seo: {
      title: 'Privacy Policy | Parker’s Consulting & Ventures Pvt Ltd',
      description: 'How Parkers Consultings & Ventures Pvt Ltd collects, uses, shares and protects your personal data, and your rights under the Digital Personal Data Protection Act, 2023.',
    },
    sections: [
      {
        paragraphs: [
          `${COMPANY} (“Parker’s”, “we”, “us”) provides loan and insurance distribution and advisory services. We respect your privacy. This Privacy Policy explains what personal data we collect through parkersconsultings.com and our services, why we collect it, who we share it with, and the rights you have under the Digital Personal Data Protection Act, 2023 (“DPDP Act”) and other applicable laws.`,
          'By using our website or submitting an enquiry, you agree to the collection and use of your information as described in this policy. Please read it carefully.',
        ],
      },
      {
        heading: '1. Information we collect',
        paragraphs: ['Information you give us when you fill in a form on our website (eligibility check, call-back request, contact form or DSA partner enquiry):'],
        list: [
          'Your name and mobile number',
          'Email address (optional)',
          'City',
          'The loan or insurance product you are interested in, an approximate loan amount or sum assured, and any message you write to us',
        ],
        after: [
          'Information collected automatically when you visit the website: IP address, browser and device type, pages visited, the website that referred you, and campaign information (such as utm_source) when you arrive from an advertisement. We use cookies for website analytics (see section 6).',
          'Information from our partners: when you apply for a product through us, partner banks, NBFCs and insurers may share the status of your application with us so that we can assist you.',
          'We do not collect biometric data. We do not ask you to upload documents on this website and we do not store your documents. When you apply for a loan or policy, you provide your documents directly to the partner institution as part of their application process.',
        ],
      },
      {
        heading: '2. How we use your information',
        list: [
          'To respond to your enquiry and contact you by phone call, SMS, WhatsApp or email about it',
          'To understand your requirement and compare suitable offers from our partner banks, NBFCs and insurers',
          'To help you apply with the partner institution you choose, and to follow up on your application',
          'To handle your questions, requests and grievances',
          'To improve our website and services using aggregated, anonymous analytics',
          'To comply with legal and regulatory obligations',
          'To send you information about other products or offers, only where you have agreed to receive it; you can opt out at any time',
        ],
      },
      {
        heading: '3. Your consent and how we contact you',
        paragraphs: [
          'When you submit an enquiry, you consent to Parker’s and the partner institutions relevant to your enquiry contacting you about it by call, SMS, WhatsApp or email. Because you have requested this contact, we may call you about your enquiry for up to 45 days from your request even if your number is registered on the National Do Not Call (DND / NCPR) registry.',
          'With your consent, partner lenders may check your credit report with a credit information company (such as CIBIL) to assess your eligibility.',
          'You may withdraw your consent at any time by writing to info@parkersconsultings.com with your mobile number. Withdrawal does not affect processing carried out before it.',
        ],
      },
      {
        heading: '4. Sharing your information',
        paragraphs: ['We do not sell or rent your personal data. We share it only in the following situations:'],
        list: [
          'With the banks, NBFCs and insurers relevant to your enquiry or application, limited to the information they need. We take your explicit consent before sharing your personal information with any third party, except where sharing is required by law or regulation.',
          'With service providers who help us run the website and our operations (for example hosting, email and analytics), under confidentiality obligations and only for those purposes.',
          'When required by law, court order or a regulatory or government authority.',
          'With an affiliate or successor entity in the event of a merger, acquisition or reorganisation, subject to this policy.',
        ],
      },
      {
        heading: '5. Data security and storage',
        paragraphs: [
          'Enquiries submitted on our website are stored securely in our database and are accessible only to authorised Parker’s staff through password-protected accounts. The website uses encrypted (HTTPS) connections. While we take reasonable security measures, no method of transmission or storage is completely secure.',
          'We keep your personal data only for as long as necessary for the purposes described in this policy and to meet legal, regulatory and audit requirements, after which it is deleted or anonymised.',
        ],
      },
      {
        heading: '6. Cookies, analytics and advertising',
        paragraphs: [
          'We use Google Analytics to understand how visitors use our website (for example, which pages are visited and how visitors arrive). This uses cookies and does not give Google your name or mobile number. You can block or delete cookies in your browser settings, or install the Google Analytics opt-out browser add-on.',
          'If we run advertising campaigns, advertising platforms such as Google or Meta may use cookies to measure how many enquiries a campaign produced. We do not share your name, mobile number or email with them for this purpose.',
        ],
      },
      {
        heading: '7. Your rights',
        paragraphs: ['Subject to applicable law, including the DPDP Act, you have the right to:'],
        list: [
          'Obtain a summary of the personal data we hold about you and how it is processed',
          'Have inaccurate or incomplete personal data corrected, completed or updated',
          'Have your personal data erased when it is no longer needed, unless we must keep it by law',
          'Withdraw your consent at any time, and restrict disclosure of your data to third parties',
          'Nominate another person to exercise your rights in the event of death or incapacity',
          'Have your grievances addressed, and approach the Data Protection Board of India if you are not satisfied with our response',
        ],
        after: [
          'As a borrower, you will always have the option to give or deny consent for the use of specific data, to restrict disclosure to third parties, to know how long your data is retained, to revoke consent already given, and to ask us to delete your data.',
          'To exercise any of these rights, email info@parkersconsultings.com or our Grievance Officer (details below). We will acknowledge your request within 48 working hours and aim to resolve it within 30 days.',
        ],
      },
      {
        heading: '8. Children',
        paragraphs: ['Our services are meant for adults aged 18 and above. We do not knowingly collect personal data from children. Education loan enquiries should be submitted by a parent or guardian.'],
      },
      {
        heading: '9. Links to other websites',
        paragraphs: ['Our website contains links to other websites, including those of our partners. We are not responsible for the privacy practices of websites we do not own or control. Please read their privacy policies.'],
      },
      {
        heading: '10. Changes to this policy',
        paragraphs: ['We may update this policy from time to time. The latest version will always be available on this page, with the date it was last updated. If we make significant changes to how we use your personal data, we will highlight them here.'],
      },
    ],
  },

  'grievance-redressal-mechanism': {
    title: 'Grievance Redressal Mechanism',
    lede: 'How to raise a concern with Parker’s, and how we resolve it.',
    seo: {
      title: 'Grievance Redressal Mechanism | Parker’s Consulting & Ventures Pvt Ltd',
      description: 'How customers can raise a grievance with Parkers Consultings & Ventures Pvt Ltd, response timelines and the details of our Nodal Grievance Redressal Officer.',
    },
    sections: [
      {
        paragraphs: [
          `${COMPANY} (hereinafter referred to as the ‘Company’) believes that customer service is its highest priority, as that is what drives growth and continuous business. The Company believes that prompt, efficient and transparent service is critical to building long-lasting customer relationships. The Company is determined to ensure expeditious and efficacious handling of customer grievances, as well as prompt remedial and preventive action (including amendment of this Mechanism as and when required) with the objective of averting repetition.`,
        ],
      },
      {
        heading: 'A. Objectives',
        paragraphs: [
          'The Company understands that despite striving to achieve high standards of customer service, there can be gaps in existing service delivery. Hence, it is critical to provide an appropriate system and process for customers to share their grievances. The Company aspires to create robust systems and processes that ensure effective and timely solutions to grievances with an impartial approach, setting higher benchmarks for stakeholder engagement. We have ensured that all employees of the Company are aware of and well versed with our Customer Grievance Redressal Mechanism (“Mechanism”). Our Mechanism is based on the following principles:',
        ],
        list: [
          'Customers are always treated equitably, without any prejudice, in all instances',
          'Grievances raised by customers are acknowledged attentively and dealt with courteously and in a timely manner, addressing the key questions on why the complainant feels aggrieved or dissatisfied',
          'Customers are provided with multiple touch points to submit their grievances',
          'Customers are informed about their rights and the mechanism to convey their grievances, as well as their rights to alternate remedies if they are not satisfied with the resolution of their grievances',
          'Grievances are investigated and redressed in a time-bound and transparent manner',
          'Grievances are reviewed and critically analysed to improve existing processes and systems, so that the recurrence of such grievances is minimised',
        ],
        after: [
          'On the basis of this Mechanism, the Company shall ensure that an appropriate mechanism subsists for receiving and addressing grievances from its customers, with the aim of resolving them equitably and expeditiously.',
          'The Mechanism encompasses adherence to the provisions of the Digital Lending Guidelines and other regulations stipulated by the Reserve Bank of India (RBI).',
        ],
      },
      {
        heading: 'B. Grievance Redressal Framework',
      },
      {
        subheading: 'B.1 How to lodge a grievance',
        paragraphs: ['Any customer having a grievance with respect to the products and services offered by the Company may reach out through any of the following channels:'],
        list: [
          'Call toll-free: 1800 1200 130',
          'Email: info@parkersconsultings.com',
          `Write a letter to: ${ADDRESS}`,
        ],
        after: ['Customers are requested to provide the following details:'],
        list2: [
          'Details of the product for which the grievance is made',
          'Date of the application submitted',
          'Details of the grievance',
          'Valid contact information, including the phone number and email ID registered with the Company at the time of availing its services',
        ],
      },
      {
        subheading: 'B.2 How we address a grievance',
        list: [
          'When a grievance is received, we will endeavour to send an acknowledgement or response within 48 working hours.',
          'After examining the matter, we will send our final response, or explain why we need more time, and shall endeavour to do so within 30 days of receipt of the grievance.',
        ],
      },
      {
        subheading: 'B.3 Nodal Grievance Redressal Officer',
        officer: true,
      },
      {
        heading: 'C. Continuous feedback from customers',
        paragraphs: ['The Company will also solicit voluntary feedback from customers on an ongoing basis to improve the quality of its customer service.'],
      },
      {
        heading: 'D. General',
        paragraphs: ['Notwithstanding anything contained in this Mechanism, the Company shall ensure compliance with any additional requirements prescribed under any laws or regulations, existing or arising from any amendment to such laws or regulations, and applicable to the Company from time to time.'],
      },
      {
        heading: 'E. Review',
        list: [
          'This Mechanism is subject to review by the Company as and when necessary.',
          'This Mechanism shall be subject to applicable laws, including the rules, regulations, guidelines, directives and instructions issued by the RBI and any other statutory authority from time to time, and shall supersede the earlier version of the Mechanism. Any change or amendment in applicable laws regarding the maintenance of an appropriate grievance redressal mechanism shall be deemed incorporated into this Mechanism by reference, and this Mechanism shall be deemed amended and revised accordingly.',
        ],
      },
    ],
  },
}
