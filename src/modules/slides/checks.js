export default function checks(text, c) {
  const sum = [...String(text).matchAll(/Time:\**\s*(\d+)\s*min/g)].reduce((a, m) => a + +m[1], 0);
  return [[sum === c.dur, `Slide times · ${sum} of ${c.dur} min`]];
}
