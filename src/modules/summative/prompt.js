export const task = (c) =>
  `an original student-facing classroom assessment with the requested number of questions, each showing "[N marks]", totalling exactly ${c.marks} marks, then a blueprint table, then "## Teacher markscheme" with answers. ` +
  (c.prog === 'MYP'
    ? 'State the criteria assessed; say that raw marks are not criterion levels and that levels 0 to 8 are judged with the guide\'s descriptors.'
    : `Calculator: ${c.calc}. Use DP command terms and assessment objectives.`);
export const rules = (c) => [
  `Marks in the student paper must add up to exactly ${c.marks}.`,
  'Do not reproduce or paraphrase IB past papers, specimen papers or Questionbank items.',
];
