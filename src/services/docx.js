// Genuine, editable Word documents built with the docx package. Arial in every run.
// Formulas are written as readable Unicode text (for example 3/4, x², √2) in Arial.
import {
  AlignmentType, BorderStyle, Document, Footer, Header, HeadingLevel, ImageRun, LevelFormat, Packer, PageBreak,
  PageNumber, Paragraph, ShadingType, Table, TableCell, TableRow, TextRun, WidthType,
} from 'docx';
import { parseBlocks, parseInline } from '../lib/markdown.js';
import { texToPlain } from '../lib/texplain.js';
import { DISCLAIMER } from '../config.js';

export const FONT = { ascii: 'Arial', hAnsi: 'Arial', cs: 'Arial', eastAsia: 'Arial' };
const SIZE = { body: 21, small: 16, h1: 32, h2: 26, h3: 22 }; // half-points
const INK = '171717', QUIET = '737373', LINE = 'C9CDD2', HEAD_FILL = 'F4F4F5';

export { DISCLAIMER };

const run = (text, opts = {}) => new TextRun({ text, font: FONT, size: opts.size ?? SIZE.body, bold: !!opts.bold, color: opts.color ?? INK });

/** Inline Markdown tokens to TextRuns. */
function runs(text, base = {}) {
  const out = [];
  for (const t of parseInline(text)) {
    if (t.t === 'text') { if (t.v) out.push(run(t.v, base)); }
    else if (t.t === 'math') out.push(run(texToPlain(t.v), base));
    else if (t.t === 'bold') out.push(...runs(t.v, { ...base, bold: true }));
    else out.push(...runs(t.v, { ...base, color: QUIET }));
  }
  return out.length ? out : [run('', base)];
}

const border = { style: BorderStyle.SINGLE, size: 4, color: LINE };
const borders = { top: border, bottom: border, left: border, right: border, insideHorizontal: border, insideVertical: border };

function table(rows) {
  const width = Math.max(...rows.map((r) => r.length));
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders,
    rows: rows.map((r, j) => new TableRow({
      tableHeader: j === 0,
      cantSplit: true,
      children: Array.from({ length: width }, (_, k) => new TableCell({
        shading: j === 0 ? { type: ShadingType.CLEAR, fill: HEAD_FILL, color: 'auto' } : undefined,
        margins: { top: 60, bottom: 60, left: 100, right: 100 },
        children: [new Paragraph({ children: runs(r[k] || '', { bold: j === 0, size: 19 }) })],
      })),
    })),
  });
}

/** Markdown text to docx body children. */
export function bodyFor(text) {
  const out = [];
  for (const b of parseBlocks(text)) {
    if (b.type === 'h') {
      const level = [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3][b.level - 1];
      out.push(new Paragraph({ heading: level, keepNext: true, spacing: { before: b.level === 1 ? 0 : 240, after: 100 }, children: runs(b.text, { bold: true, size: SIZE[`h${b.level}`] }) }));
    } else if (b.type === 'p') out.push(new Paragraph({ spacing: { after: 100 }, children: runs(b.text) }));
    else if (b.type === 'quote') out.push(new Paragraph({ spacing: { after: 100 }, indent: { left: 240 }, children: runs(b.text, { color: QUIET, size: 19 }) }));
    else if (b.type === 'hr') out.push(new Paragraph({ children: [new PageBreak()] }));
    else if (b.type === 'ul' || b.type === 'ol') {
      b.items.forEach((it) => out.push(new Paragraph({ numbering: { reference: b.type === 'ul' ? 'pf-bullets' : 'pf-numbers', level: 0 }, spacing: { after: 60 }, children: runs(it) })));
    } else if (b.type === 'table') {
      out.push(table(b.rows));
      out.push(new Paragraph({ spacing: { after: 60 }, children: [] }));
    }
  }
  return out;
}

/**
 * Build a .docx Blob (or Uint8Array in tests).
 * meta: one line stamped at the top (programme, subject, version, date).
 * options: { planfolioLogo?: Uint8Array, schoolLogo?: { data: Uint8Array, type: 'png'|'jpg' }, schoolName?: string, asBuffer?: boolean }
 */
export async function makeDocx(text, meta, options = {}) {
  const headerKids = [];
  const logos = [];
  if (options.schoolLogo) logos.push(new ImageRun({ type: options.schoolLogo.type || 'png', data: options.schoolLogo.data, transformation: { width: options.schoolLogo.width || 120, height: options.schoolLogo.height || 40 } }));
  if (options.schoolName) logos.push(run(`${logos.length ? '  ' : ''}${options.schoolName}`, { size: SIZE.small, color: QUIET }));
  if (logos.length) headerKids.push(new Paragraph({ children: logos }));
  if (options.planfolioLogo) headerKids.push(new Paragraph({ alignment: AlignmentType.RIGHT, children: [new ImageRun({ type: 'png', data: options.planfolioLogo, transformation: { width: 105, height: 24 } })] }));

  const footer = new Footer({
    children: [
      new Paragraph({ alignment: AlignmentType.CENTER, children: [run('Planfolio · independent, not affiliated with the IB · teacher review required · page ', { size: SIZE.small, color: QUIET }), new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: SIZE.small, color: QUIET }), run(' of ', { size: SIZE.small, color: QUIET }), new TextRun({ children: [PageNumber.TOTAL_PAGES], font: FONT, size: SIZE.small, color: QUIET })] }),
    ],
  });

  const doc = new Document({
    creator: 'Planfolio',
    title: String(meta || 'Planfolio document').slice(0, 200),
    description: 'Created with Planfolio. Teacher review required.',
    styles: {
      default: {
        document: { run: { font: FONT, size: SIZE.body, color: INK } },
        heading1: { run: { font: FONT, size: SIZE.h1, bold: true, color: INK } },
        heading2: { run: { font: FONT, size: SIZE.h2, bold: true, color: INK } },
        heading3: { run: { font: FONT, size: SIZE.h3, bold: true, color: INK } },
      },
    },
    numbering: {
      config: [
        { reference: 'pf-bullets', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { run: { font: FONT }, paragraph: { indent: { left: 360, hanging: 240 } } } }] },
        { reference: 'pf-numbers', levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { run: { font: FONT }, paragraph: { indent: { left: 360, hanging: 300 } } } }] },
      ],
    },
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1000, right: 1000, bottom: 1000, left: 1000, header: 500, footer: 500 } } },
      headers: headerKids.length ? { default: new Header({ children: headerKids }) } : undefined,
      footers: { default: footer },
      children: [
        new Paragraph({ spacing: { after: 200 }, children: [run(meta || '', { size: SIZE.small, color: QUIET })] }),
        ...bodyFor(text),
        new Paragraph({ spacing: { before: 400 }, children: [run(DISCLAIMER, { size: SIZE.small, color: QUIET })] }),
      ],
    }],
  });
  return options.asBuffer ? Packer.toBuffer(doc) : Packer.toBlob(doc);
}
