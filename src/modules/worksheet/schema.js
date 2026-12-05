export default {
  required: [
    { label: 'Questions', pattern: /^## Questions/m },
    { label: 'Teacher markscheme', pattern: /^## Teacher markscheme/m },
  ],
  format: ['"## Worked example", "## Questions" with "**Question N.**" items moving from retrieval to reasoning and extension, working space after each, then "---" and "## Teacher markscheme" table (question, answer, marks).'],
};
