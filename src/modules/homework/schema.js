export default {
  required: [
    { label: 'Estimated time', pattern: /estimated time/i },
    { label: 'Questions', pattern: /^## Questions/m },
    { label: 'Teacher markscheme', pattern: /^## Teacher markscheme/m },
  ],
  format: ['"**Estimated time:** N minutes" and permitted resources, "## Questions" with "**Question N.**" items, then "---" and "## Teacher markscheme" table.'],
};
