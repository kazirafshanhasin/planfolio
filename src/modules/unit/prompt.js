export const task = (c) =>
  c.prog === 'MYP'
    ? 'a complete MYP unit plan with the requested number of lessons: key and related concepts, global context and exploration, statement of inquiry, factual, conceptual and debatable questions, objectives and the criteria assessed, ATL skills taught and evidenced, summative assessment and its link to the inquiry, formative checkpoints, a lesson-sequence table and before/during/after reflection.'
    : 'a complete DP unit plan with the requested number of lessons: syllabus content (references only where you are certain, otherwise "Confirm in your guide"), assessment objectives, conceptual understanding, prior knowledge, ATL skills, a TOK connection, international-mindedness, assessment opportunities, a lesson-sequence table and reflection.';
export const rules = (c) =>
  c.prog === 'MYP'
    ? ['Do not use DP fields (syllabus content codes, TOK, SL/HL assessment objectives).']
    : ['Do not use MYP global contexts, statements of inquiry or criteria A to D.'];
