// Site-wide settings. Charity details live here and nowhere else.

export const APP = {
  name: 'Planfolio',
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
    'Planfolio is free and always will be. If it saved you time, you can give the price of a coffee, about $10, to Humanity Exists. Every donation goes to the charity, not to Planfolio. Giving is optional.',
  mobile: [
    { service: 'bKash', number: '01716400432' },
    { service: 'bKash', number: '01676597901' },
    { service: 'Nagad', number: '01682638861' },
  ],
  // OPEN: confirm with Humanity Exists whether the bKash numbers take Payment or Send Money.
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
  // OPEN: stays false until Humanity Exists confirms the account may be shown on Planfolio.
  showBankDetails: false,
  bank: {
    bank: 'Premier Bank Limited',
    branch: 'Matuail Branch',
    account: '0012100001135',
    accountName: 'Sanjana Haque',
    routing: '235274001',
  },
  // OPEN: the exact Facebook page link. The poster's text is not a working link, so nothing is shown until confirmed.
  facebookUrl: '',
};

export const DISCLAIMER =
  'Planfolio is an independent planning tool, not affiliated with or endorsed by the International Baccalaureate Organization. AI drafts require teacher review; official subject guides remain the authority. Assessments are teacher-created classroom resources, not official IB examinations.';
