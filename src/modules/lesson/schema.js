export default {
  required: [
    { label: 'Lesson headings', pattern: /^## Lesson \d+/m },
    { label: 'Timing table', pattern: /^\|\s*\d+\s*min\s*\|/m },
    { label: 'Success criteria', pattern: /^#{2,3} Success criteria/m },
  ],
  format: [
    'One "## Lesson N: title" heading per lesson.',
    'Under each lesson: "### Objectives", "### Success criteria", "### Prior knowledge check", "### Timing (N minutes)" as a table whose first column is "N min", then "### Differentiation", "### Formative check", "### Homework" (if useful) and "### Reflection".',
  ],
};
