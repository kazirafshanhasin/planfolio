// MYP and DP unit plans use different fields. Never mix them.
export default {
  byProgramme: {
    MYP: {
      required: [
        { label: 'Statement of inquiry', pattern: /statement of inquiry/i },
        { label: 'Global context', pattern: /global context/i },
        { label: 'Inquiry questions', pattern: /factual/i },
        { label: 'Criteria', pattern: /criteri/i },
        { label: 'Lesson sequence', pattern: /^## Lesson sequence/m },
        { label: 'Reflection', pattern: /^## Reflection/m },
      ],
      forbidden: [{ label: 'DP fields', pattern: /^\|\s*(Syllabus content|Assessment objectives|TOK link)\s*\|/im }],
    },
    DP: {
      required: [
        { label: 'Syllabus content', pattern: /syllabus content/i },
        { label: 'Assessment objectives', pattern: /assessment objectives/i },
        { label: 'TOK link', pattern: /TOK/ },
        { label: 'Lesson sequence', pattern: /^## Lesson sequence/m },
        { label: 'Reflection', pattern: /^## Reflection/m },
      ],
      forbidden: [{ label: 'MYP fields', pattern: /global context|statement of inquiry|criterion [A-D]\b/i }],
    },
  },
  format: [
    'MYP: "## Inquiry" table (key concept, related concepts, global context and exploration, statement of inquiry), "### Inquiry questions" (factual, conceptual, debatable), "## Objectives and criteria", "## ATL skills", "## Summative assessment", "## Lesson sequence" table, "## Reflection" (before, during, after).',
    'DP: "## Syllabus and objectives" table (syllabus content, assessment objectives, TOK link, international-mindedness, teaching hours), "## Conceptual understanding", "## ATL skills", "## Assessment opportunities", "## Lesson sequence" table, "## Reflection".',
  ],
};
