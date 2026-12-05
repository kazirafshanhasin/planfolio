export default {
  id: 'lesson', hash: 'lesson-plan', name: 'Lesson planner', short: 'Lesson plan', group: 'Planning',
  desc: 'One lesson or a sequence, timed to the minute, with checks and differentiation.',
  qty: 'Number of lessons', def: 5, max: 40,
  next: ['worksheet', 'slides', 'homework', 'differentiate', 'formative'],
};
