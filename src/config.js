// Site-wide settings. Charity details live here and nowhere else.

// Branding: change the name and Word font here, colours and the interface font in src/styles/tokens.css,
// and the logo and icon files in public/ (same file names). See docs for the full checklist.
export const APP = {
  name: 'Planfolio',
  description: 'Free planning documents for IB MYP and DP teachers',
  font: 'Arial', // Word exports; the interface and print use --font in tokens.css
  version: '0.1.0',
  author: { name: 'Kazi Rafshan Hasin', url: 'https://www.linkedin.com/in/iamkrafshan' },
};

export const GEMINI = {
  base: 'https://generativelanguage.googleapis.com/v1beta/',
  defaultModel: 'gemini-3.5-flash',
  lightModel: 'gemini-3.1-flash-lite',
  maxOutputTokens: 8192,
  temperature: 0.6,
};

export const CHARITY = {
  name: 'Humanity Exists',
  intro:
    `${APP.name} is free and always will be. If it saved you time, you can give the price of a coffee, about $10, to Humanity Exists. Every donation goes to the charity, not to ${APP.name}. Giving is optional.`,
  mobile: [
    { service: 'bKash', number: '01716400432' },
    { service: 'bKash', number: '01676597901' },
    { service: 'Nagad', number: '01682638861' },
  ],
  // Owner confirmed 2026-12-06: keep the neutral wording; the charity advises Send Money or Payment.
  howToSend:
    'Open bKash or Nagad, choose Send Money or Payment as Humanity Exists advises, enter the number and amount, and confirm with your PIN.',
  abroad: {
    services: [
      { name: 'Taptap Send', url: 'https://www.taptapsend.com/' },
      { name: 'WorldRemit', url: 'https://www.worldremit.com/' },
      { name: 'Wise', url: 'https://wise.com/' },
    ],
    steps: 'Choose Bangladesh, then bank transfer, then enter the details.',
  },
  // Owner confirmed 2026-12-06 that Humanity Exists agrees to show the account.
  showBankDetails: true,
  bank: {
    bank: 'Premier Bank Limited',
    branch: 'Matuail Branch',
    account: '0012100001135',
    accountName: 'Sanjana Haque',
    routing: '235274001',
  },
  // The charity's Facebook page link. Empty hides the line; add the exact https://www.facebook.com/... address to show it.
  facebookUrl: '',
};

export const DISCLAIMER =
  `${APP.name} is an independent planning tool, not affiliated with or endorsed by the International Baccalaureate Organization. AI drafts require teacher review; official subject guides remain the authority. Assessments are teacher-created classroom resources, not official IB examinations.`;
