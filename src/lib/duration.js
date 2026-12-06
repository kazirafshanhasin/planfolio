// "Change duration" without AI: rescale timing rows so every lesson (or the slide deck)
// adds up exactly to the new length. Proportions are kept; the split never goes negative.
import { split } from './text.js';
import { splitSections, joinSections } from './sections.js';

const ROW = /^(\|\s*)(\d+)(\s*min\s*\|)/gm;
const TIME = /(Time:\**\s*)(\d+)(\s*min)/g;

function rescale(text, re, total) {
  const found = [...text.matchAll(re)].map((m) => +m[2]);
  if (!found.length) return text;
  const parts = split(total, found.map((v, i) => [i, Math.max(1, v)]));
  let k = 0;
  return text.replace(re, (_, a, __, b) => `${a}${parts[k++][1]}${b}`);
}

/** Lesson plans: each "## Lesson" section's timing rows total the new length. */
export function changeLessonDuration(text, minutes) {
  const secs = splitSections(text).map((s) => (/^Lesson\b/i.test(s.title)
    ? { ...s, text: rescale(s.text, ROW, minutes).replace(/(### Timing \()\d+( minutes\))/, `$1${minutes}$2`) }
    : s));
  return joinSections(secs);
}

/** Slides: all "Time: N min" lines total the new length. */
export const changeSlidesDuration = (text, minutes) => rescale(text, TIME, minutes);

export const durationTools = ['lesson', 'slides'];

export function changeDuration(tool, text, minutes) {
  if (tool === 'lesson') return changeLessonDuration(text, minutes);
  if (tool === 'slides') return changeSlidesDuration(text, minutes);
  return text;
}
