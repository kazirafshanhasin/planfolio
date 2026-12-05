export default {
  id: 'unit', hash: 'unit-plan', name: 'Unit planner', short: 'Unit plan', group: 'Planning',
  desc: 'Design a coherent unit: inquiry, objectives, assessment and a lesson sequence.',
  qty: 'Number of lessons', def: 8, max: 40,
  next: ['lesson', 'formative', 'summative'],
};
