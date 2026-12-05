export default {
  required: [
    { label: 'Markscheme table', pattern: /^\|\s*Question\s*\|/im },
    { label: 'Total', pattern: /Total:\**\s*\d+/ },
  ],
  format: ['"## Markscheme" table (question, answer and method, marks, guidance) with one row per question or part, using the paper\'s exact numbering (1, 2(a), 2(b)); method (M), accuracy (A) and reasoning (R) marks where the subject uses them; accepted alternatives; then "**Total: N marks**".'],
};
