// Genuine, editable Word documents built with the docx package. Arial in every run.
// Formulas are written as readable Unicode text (for example 3/4, x², √2) in Arial.
import {
  AlignmentType, BorderStyle, Document, Footer, Header, HeadingLevel, ImageRun, LevelFormat, Packer, PageBreak,
  PageNumber, PageOrientation, Paragraph, ShadingType, Table, TableCell, TableLayoutType, TableRow, TextRun, VerticalAlign, WidthType,
} from 'docx';
import { parseBlocks, parseInline } from '../lib/markdown.js';
import { texToPlain } from '../lib/texplain.js';
import { DISCLAIMER, APP } from '../config.js';
import { PAPER, fitLogo } from './exportOptions.js';

export const FONT = { ascii: APP.font, hAnsi: APP.font, cs: APP.font, eastAsia: APP.font };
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
export function bodyFor(text, { keepLast = false } = {}) {
  const out = [];
  let list = 0; // each numbered list restarts at 1
  const blocks = parseBlocks(text);
  const lastIdx = blocks.length - 1;

  blocks.forEach((b, i) => {
    const keepNext = keepLast && i === lastIdx; // the closing disclaimer never sits alone on a page
    if (b.type === 'h') {
      const level = [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3][b.level - 1];
      out.push(new Paragraph({ heading: level, keepNext: true, spacing: { before: b.level === 1 ? 0 : 240, after: 100 }, children: runs(b.text, { bold: true, size: SIZE[`h${b.level}`] }) }));
    } else if (b.type === 'p') out.push(new Paragraph({ keepNext, keepLines: keepNext, spacing: { after: 100 }, children: runs(b.text) }));
    else if (b.type === 'quote') out.push(new Paragraph({ keepNext, keepLines: keepNext, spacing: { after: 100 }, indent: { left: 240 }, children: runs(b.text, { color: QUIET, size: 19 }) }));
    else if (b.type === 'hr') out.push(new Paragraph({ children: [new PageBreak()] }));
    else if (b.type === 'ul' || b.type === 'ol') {
      const numbering = b.type === 'ul' ? { reference: 'pf-bullets', level: 0 } : { reference: 'pf-numbers', level: 0, instance: ++list };
      b.items.forEach((it, k) => out.push(new Paragraph({ numbering, keepNext: keepNext && k === b.items.length - 1, spacing: { after: 60 }, children: runs(it) })));
    } else if (b.type === 'table') {
      out.push(table(b.rows));
      out.push(new Paragraph({ keepNext, spacing: { after: 60 }, children: [] }));
    }
  });
  return out;
}

const MARGIN = 1000; // twips, about 18 mm

const PX = 15; // twips per pixel at 96 dpi
const none = { style: BorderStyle.NONE, size: 0, color: 'auto' };

/**
 * Header: school logo, school name, then the Planfolio logo at the right edge.
 * A borderless table keeps all three vertically centred, which inline images in one line cannot.
 */
function headerFor({ planfolioLogo, schoolLogo, schoolName }, textWidth) {
  if (!planfolioLogo && !schoolLogo && !schoolName) return undefined;
  const cells = [];
  const cell = (width, children, alignment = AlignmentType.LEFT) => cells.push({ width, el: new TableCell({
    width: { size: width, type: WidthType.DXA },
    verticalAlign: VerticalAlign.CENTER,
    margins: { top: 0, bottom: 80, left: 0, right: 0 },
    borders: { top: none, left: none, right: none, bottom: { style: BorderStyle.SINGLE, size: 4, color: LINE } },
    children: [new Paragraph({ alignment, children })],
  }) });

  let pf = null;
  if (planfolioLogo) {
    const size = fitLogo(planfolioLogo.w || 840, planfolioLogo.h || 192, 22, 120);
    pf = { width: size.width * PX + 60, run: new ImageRun({ type: 'png', data: planfolioLogo.data, transformation: size, altText: { name: APP.name, title: APP.name, description: APP.name } }) };
  }
  let used = pf ? pf.width : 0;
  if (schoolLogo) {
    const size = fitLogo(schoolLogo.w, schoolLogo.h, 36, 180);
    const width = size.width * PX + 200;
    used += width;
    cell(width, [new ImageRun({ type: 'png', data: schoolLogo.data, transformation: size, altText: { name: 'School logo', title: 'School logo', description: schoolName ? `${schoolName} logo` : 'School logo' } })]);
  }
  cell(Math.max(textWidth - used, 600), schoolName ? [run(schoolName, { size: 20, color: INK })] : []);
  if (pf) cell(pf.width, [pf.run], AlignmentType.RIGHT);

  return new Header({
    children: [
      new Table({
        width: { size: textWidth, type: WidthType.DXA },
        layout: TableLayoutType.FIXED,
        columnWidths: cells.map((c) => c.width),
        borders: { top: none, left: none, right: none, bottom: none, insideHorizontal: none, insideVertical: none },
        rows: [new TableRow({ children: cells.map((c) => c.el) })],
      }),
      new Paragraph({ spacing: { before: 0, after: 0 }, children: [run('', { size: 2 })] }),
    ],
  });
}

/**
 * Build a .docx Blob (or Uint8Array in tests).
 * meta: one line stamped at the top (programme, subject, version, date).
 * options: {
 *   paper?: 'A4'|'Letter', orientation?: 'portrait'|'landscape',
 *   planfolioLogo?: { data: Uint8Array, w, h }, schoolLogo?: { data: Uint8Array, w, h } (PNG),
 *   schoolName?: string, asBuffer?: boolean }
 */
export async function makeDocx(text, meta, options = {}) {
  const paper = PAPER[options.paper] || PAPER.A4;
  const landscape = options.orientation === 'landscape';
  const textWidth = (landscape ? paper.h : paper.w) - 2 * MARGIN;
  const header = headerFor(options, textWidth);

  const quiet = (t) => run(t, { size: SIZE.small, color: QUIET });
  const field = (f) => new TextRun({ children: [f], font: FONT, size: SIZE.small, color: QUIET });
  const footer = new Footer({
    children: [
      new Paragraph({ alignment: AlignmentType.CENTER, children: [quiet(`${APP.name} · independent, not affiliated with the IB · teacher review required · page `), field(PageNumber.CURRENT), quiet(' of '), field(PageNumber.TOTAL_PAGES)] }),
    ],
  });

  const doc = new Document({
    creator: APP.name,
    title: String(meta || `${APP.name} document`).slice(0, 200),
    description: `Created with ${APP.name}. Teacher review required.`,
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
      properties: {
        page: {
          size: { width: paper.w, height: paper.h, orientation: landscape ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT },
          margin: { top: MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN, header: 500, footer: 500 },
        },
      },
      headers: header ? { default: header } : undefined,
      footers: { default: footer },
      children: [
        new Paragraph({ spacing: { after: 200 }, children: [run(meta || '', { size: SIZE.small, color: QUIET })] }),
        ...bodyFor(text, { keepLast: true }),
        new Paragraph({ keepLines: true, spacing: { before: 240 }, children: [run(DISCLAIMER, { size: SIZE.small, color: QUIET })] }),
      ],
    }],
  });
  return options.asBuffer ? Packer.toArrayBuffer(doc) : Packer.toBlob(doc);
}
