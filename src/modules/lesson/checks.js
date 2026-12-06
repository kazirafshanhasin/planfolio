/** Each lesson's timing rows must add up to the lesson length. */
export default function checks(text, c) {
  const out = String(text).split(/^## /m).slice(1).filter((s) => /^Lesson/.test(s)).map((s) => {
    const name = s.split('\n')[0].split(':')[0].trim();
    const sum = [...s.matchAll(/^\|\s*(\d+)\s*min/gm)].reduce((a, m) => a + +m[1], 0);
    return [sum === c.dur, `${name} · ${sum} of ${c.dur} min`];
  });
  // Science lessons with practical work need safety notes.
  if (c.group === 'Sciences' && /practical|laborator|experiment|investigat/i.test(text)) {
    const has = /^#{2,4}\s*(laboratory |lab )?safety|\*\*(laboratory |lab )?safety/im.test(text);
    out.push([has, has ? 'Lab safety · included' : 'Lab safety · add safety notes for the practical']);
  }
  return out;
}
