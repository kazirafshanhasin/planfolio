// The ten modules. Each folder holds index.js (metadata), prompt.js, schema.js, demo.js and checks.js.
import { calcAllowed } from '../lib/maths.js';
import katex from 'katex';
import { mathIn } from '../lib/markdown.js';
import { isCoursework } from './shared.js';

import annualMeta from './annual/index.js';
import * as annualPrompt from './annual/prompt.js';
import annualSchema from './annual/schema.js';
import annualDemo from './annual/demo.js';
import annualChecks from './annual/checks.js';
import unitMeta from './unit/index.js';
import * as unitPrompt from './unit/prompt.js';
import unitSchema from './unit/schema.js';
import unitDemo from './unit/demo.js';
import unitChecks from './unit/checks.js';
import lessonMeta from './lesson/index.js';
import * as lessonPrompt from './lesson/prompt.js';
import lessonSchema from './lesson/schema.js';
import lessonDemo from './lesson/demo.js';
import lessonChecks from './lesson/checks.js';
import formativeMeta from './formative/index.js';
import * as formativePrompt from './formative/prompt.js';
import formativeSchema from './formative/schema.js';
import formativeDemo from './formative/demo.js';
import formativeChecks from './formative/checks.js';
import summativeMeta from './summative/index.js';
import * as summativePrompt from './summative/prompt.js';
import summativeSchema from './summative/schema.js';
import summativeDemo from './summative/demo.js';
import summativeChecks from './summative/checks.js';
import markschemeMeta from './markscheme/index.js';
import * as markschemePrompt from './markscheme/prompt.js';
import markschemeSchema from './markscheme/schema.js';
import markschemeDemo from './markscheme/demo.js';
import markschemeChecks from './markscheme/checks.js';
import worksheetMeta from './worksheet/index.js';
import * as worksheetPrompt from './worksheet/prompt.js';
import worksheetSchema from './worksheet/schema.js';
import worksheetDemo from './worksheet/demo.js';
import worksheetChecks from './worksheet/checks.js';
import differentiateMeta from './differentiate/index.js';
import * as differentiatePrompt from './differentiate/prompt.js';
import differentiateSchema from './differentiate/schema.js';
import differentiateDemo from './differentiate/demo.js';
import differentiateChecks from './differentiate/checks.js';
import homeworkMeta from './homework/index.js';
import * as homeworkPrompt from './homework/prompt.js';
import homeworkSchema from './homework/schema.js';
import homeworkDemo from './homework/demo.js';
import homeworkChecks from './homework/checks.js';
import slidesMeta from './slides/index.js';
import * as slidesPrompt from './slides/prompt.js';
import slidesSchema from './slides/schema.js';
import slidesDemo from './slides/demo.js';
import slidesChecks from './slides/checks.js';

const mod = (meta, prompt, schema, demo, checks) => ({ ...meta, prompt, schema, demo, checks });

/** In sidebar order. */
export const TOOLS = [
  mod(annualMeta, annualPrompt, annualSchema, annualDemo, annualChecks),
  mod(unitMeta, unitPrompt, unitSchema, unitDemo, unitChecks),
  mod(lessonMeta, lessonPrompt, lessonSchema, lessonDemo, lessonChecks),
  mod(formativeMeta, formativePrompt, formativeSchema, formativeDemo, formativeChecks),
  mod(summativeMeta, summativePrompt, summativeSchema, summativeDemo, summativeChecks),
  mod(markschemeMeta, markschemePrompt, markschemeSchema, markschemeDemo, markschemeChecks),
  mod(worksheetMeta, worksheetPrompt, worksheetSchema, worksheetDemo, worksheetChecks),
  mod(differentiateMeta, differentiatePrompt, differentiateSchema, differentiateDemo, differentiateChecks),
  mod(homeworkMeta, homeworkPrompt, homeworkSchema, homeworkDemo, homeworkChecks),
  mod(slidesMeta, slidesPrompt, slidesSchema, slidesDemo, slidesChecks),
];

export const T = (id) => TOOLS.find((t) => t.id === id);
export const byHash = (hash) => TOOLS.find((t) => t.hash === hash);

/** Coursework assessments are supervision plans, never papers a student could submit. */
export const COURSEWORK_TOOLS = ['summative', 'markscheme'];
const COURSEWORK_SCHEMA = {
  required: [
    { label: 'Milestones', pattern: /^## Milestones/m },
    { label: 'Supervision and feedback', pattern: /^## Supervision and feedback/m },
    { label: 'Academic integrity', pattern: /^## Academic integrity/m },
  ],
  format: ['Coursework: "## Milestones" table (week, milestone, student evidence, teacher check), "## Supervision and feedback" (what feedback the guide allows; confirm limits in the guide), "## Academic integrity" (citation, AI declaration, authentication). Never write any part of the student\'s work.'],
};
export const courseworkMode = (tool, ctx) => !!ctx && COURSEWORK_TOOLS.includes(tool) && isCoursework(ctx);

/** The schema that applies (unit plans differ between MYP and DP; coursework has its own). */
export function schemaFor(tool, prog, ctx) {
  if (courseworkMode(tool, ctx)) return COURSEWORK_SCHEMA;
  const s = T(tool).schema;
  return s.byProgramme ? { ...s.byProgramme[prog], format: s.format } : s;
}

/** Document title used for saving and for "Create next". */
export function docTitle(tool, ctx) {
  const t = T(tool);
  const calc = tool === 'summative' && ctx.prog === 'DP' && ctx.group === 'Mathematics' && !courseworkMode(tool, ctx)
    ? (calcAllowed(ctx) ? ', calculator' : ', non-calculator') : '';
  return `${t.short}${calc}: ${ctx.unit}`;
}

/** Demo template for a tool. */
export const demoFor = (tool, ctx, parent) => T(tool).demo(ctx, parent);

/** Count LaTeX expressions that KaTeX cannot parse. */
export function latexErrors(text) {
  const exprs = mathIn(text);
  const bad = exprs.filter((tex) => {
    try { katex.renderToString(tex, { throwOnError: true, strict: 'ignore' }); return false; } catch { return true; }
  });
  return { total: exprs.length, bad };
}

/**
 * Every automatic check for a document: the module's own, required sections, programme mixing and LaTeX.
 * Returns [ok, message] pairs, shown above the document as quiet tallies with a dot.
 */
export function runChecks(tool, text, ctx, parent) {
  const out = courseworkMode(tool, ctx) ? [] : [...T(tool).checks(text, ctx, parent)];
  const s = schemaFor(tool, ctx.prog, ctx);
  const req = s.required || [];
  const missing = req.filter((r) => !r.pattern.test(text));
  out.push([!missing.length, missing.length ? `Sections · missing ${missing.map((m) => m.label.toLowerCase()).join(', ')}` : `Sections · ${req.length} of ${req.length} present`]);
  const mixed = (s.forbidden || []).filter((f) => f.pattern.test(text));
  if (mixed.length) out.push([false, `Programme · ${mixed.map((m) => m.label).join(', ')} found in a ${ctx.prog} plan`]);
  const tex = latexErrors(text);
  if (tex.total) out.push([!tex.bad.length, tex.bad.length ? `LaTeX · ${tex.bad.length} of ${tex.total} formulas need fixing` : `LaTeX · ${tex.total} of ${tex.total} formulas parse`]);
  return out;
}
