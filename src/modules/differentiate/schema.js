export default {
  required: [
    { label: 'Tasks', pattern: /^## Task \d+/m },
    { label: 'Support, core and extension', pattern: /Support[\s\S]*Core[\s\S]*Extension/ },
  ],
  format: ['One "## Task N: goal" per task with "**Shared goal.**", a table (version, task, scaffold) with Support, Core and Extension rows, success criteria and "**Answer.**".'],
};
