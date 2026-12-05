export default {
  required: [
    { label: 'Time available', pattern: /^## Time available/m },
    { label: 'Week-by-week map', pattern: /^## Week-by-week map/m },
  ],
  format: ['"## Time available" (weeks x lessons x minutes = total hours), "## Unit sequence", "## Week-by-week map" table (week, unit or topic, focus, assessment) with one row per week, "## Assessment schedule", "## ATL integration", "## Coverage check".'],
};
