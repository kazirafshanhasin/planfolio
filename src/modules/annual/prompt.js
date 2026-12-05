export const task = () => 'a week-by-week annual curriculum map for the requested number of teaching weeks. Respect lessons per week and lesson length; state total teaching hours; include the unit sequence, objectives, formative and summative points, revision and two buffer weeks, ATL integration and a coverage check.';
export const rules = (c) => [
  `The week-by-week table has exactly ${c.qty} rows, one per teaching week.`,
  c.prog === 'DP' ? 'Keep total hours within the course guidance (SL 150 h, HL 240 h across both years).' : 'MYP: at least 50 teaching hours per subject group per year.',
];
