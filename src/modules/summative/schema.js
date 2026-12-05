export default {
  required: [
    { label: 'Classroom resource label', pattern: /not an official IB examination/i },
    { label: 'Instructions', pattern: /^## Instructions/m },
    { label: 'Marks per question', pattern: /\[\d+\s*marks?\]/i },
    { label: 'Blueprint', pattern: /^## Blueprint/m },
    { label: 'Teacher markscheme', pattern: /^## Teacher markscheme/m },
  ],
  format: [
    'Cover table (candidate name, class, time allowed, total marks), the line "Teacher-created classroom resource, not an official IB examination.", "## Instructions", "## Questions" with each question as "**Question N.** text **[N marks]**" and any parts as "(a) text [N marks]", "## Blueprint" table (question, objective or criterion, level, marks), then "---" and "## Teacher markscheme" table (question, answer, marks, guidance).',
  ],
};
