import { studentMarks } from '../shared.js';
export default function checks(text, c) {
  const sum = studentMarks(text).reduce((a, b) => a + b, 0);
  return [
    [sum === c.marks, `Marks · ${sum} of ${c.marks}`],
    [/^## Teacher markscheme/m.test(text), 'Markscheme kept separate'],
  ];
}
