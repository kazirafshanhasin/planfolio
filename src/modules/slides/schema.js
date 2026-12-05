export default {
  required: [
    { label: 'Slides', pattern: /^## Slide \d+/m },
    { label: 'Slide times', pattern: /Time:\**\s*\d+\s*min/ },
  ],
  format: ['One "## Slide N: title" per slide with "- **On screen:**", "- **Visual:**", "- **Speaker notes:**" and "- **Time:** N min".'],
};
