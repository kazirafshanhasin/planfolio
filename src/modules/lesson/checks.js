/** Each lesson's timing rows must add up to the lesson length. */
export default function checks(text, c) {
  return String(text).split(/^## /m).slice(1).filter((s) => /^Lesson/.test(s)).map((s) => {
    const name = s.split('\n')[0].split(':')[0].trim();
    const sum = [...s.matchAll(/^\|\s*(\d+)\s*min/gm)].reduce((a, m) => a + +m[1], 0);
    return [sum === c.dur, `${name} · ${sum} of ${c.dur} min`];
  });
}
