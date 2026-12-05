export const task = () =>
  'the requested number of lesson plans. Each lesson: objectives, measurable success criteria, a prior-knowledge check, a timing table whose first column is "N min" and whose minutes add up exactly to the lesson length, teacher and student actions, differentiation (support and stretch, without naming or labelling students), a formative check with the expected response, homework if useful, resources and safety needs, and a teacher reflection prompt.';
export const rules = (c) => [
  `Each lesson's timing rows must add up to exactly ${c.dur} minutes.`,
  'Sciences: include laboratory safety considerations for any practical work.',
];
