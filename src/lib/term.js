// The term calendar: which day each lesson falls on, which topic it teaches, and where the assessments go.
// Dates are plain 'YYYY-MM-DD' strings worked in UTC, so time zones and daylight saving never shift a day.
import { split } from './text.js';

const SCHOOL_DAYS = { 'sun-thu': [0, 1, 2, 3, 4], 'mon-fri': [1, 2, 3, 4, 5] };
const DAY = 86400000;
const toMs = (iso) => Date.parse(`${iso}T00:00:00Z`);
const toIso = (ms) => new Date(ms).toISOString().slice(0, 10);
const isIso = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) && !Number.isNaN(toMs(s));

/** Weekday numbers (0 = Sunday) for each lesson slot in a week, sorted; repeats mean double lessons. */
export function lessonDays(week, perWeek) {
  const days = SCHOOL_DAYS[week] || SCHOOL_DAYS['mon-fri'];
  const n = Math.max(1, Math.min(10, Math.round(perWeek) || 1));
  const picks = n <= 5
    ? Array.from({ length: n }, (_, i) => days[Math.round((i * 5) / n)])
    : [...days, ...days.slice(0, n - 5)];
  return picks.sort((a, b) => a - b);
}

/** Lesson dates and week numbers from start to end. */
function slots(start, end, week, perWeek) {
  const days = lessonDays(week, perWeek);
  const first = (SCHOOL_DAYS[week] || SCHOOL_DAYS['mon-fri'])[0];
  const s = toMs(start), e = toMs(end);
  const weekStart = s - (((new Date(s).getUTCDay() - first) + 7) % 7) * DAY; // the week's first school day
  const out = [];
  for (let t = s; t <= e; t += DAY) {
    const count = days.filter((d) => d === new Date(t).getUTCDay()).length;
    for (let k = 0; k < count; k++) out.push({ date: toIso(t), week: Math.floor((t - weekStart) / DAY / 7) + 1 });
  }
  return out;
}

/** A plain message for a term that can't be laid out, or null. */
export function validateTerm(t) {
  if (!isIso(t.start) || !isIso(t.end)) return "Enter the term's start and end dates.";
  if (t.end < t.start) return 'The term ends before it starts.';
  if (!(Number(t.perWeek) >= 1 && Number(t.perWeek) <= 10)) return 'Lessons per week must be between 1 and 10.';
  if (!(Number(t.hours) > 0)) return 'Enter the total teaching hours.';
  if (!slots(t.start, t.end, t.week, t.perWeek).length) return 'No teaching days fall between these dates.';
  return null;
}

/**
 * Lay out the term. Topics run in order in blocks as even as possible; a formative closes each block but the last
 * (one at the midpoint when there is a single topic), none in a term shorter than two weeks; the last lesson is the summative.
 */
export function buildCalendar({ start, end, week, perWeek, hours, topics = [], minutes }) {
  const dated = slots(start, end, week, perWeek);
  const n = dated.length;
  const weeks = n ? dated[n - 1].week : 0;
  const mins = minutes ? Math.max(15, Math.round(minutes)) : Math.max(15, Math.round((hours * 60) / Math.max(1, n) / 5) * 5);

  // Topics, merged when there are more topics than lessons.
  let names = topics.map((x) => String(x).trim()).filter(Boolean);
  if (!names.length) names = ['Unit'];
  if (names.length > n && n) {
    const groups = split(names.length, Array.from({ length: n }, (_, i) => [i, 1]));
    let k = 0;
    names = groups.map(([, size]) => names.slice(k, (k += size)).join(' and '));
  }
  const blocks = split(n, names.map((t) => [t, 1]));

  const lessons = [];
  let formative = 0;
  blocks.forEach(([topic, size], ti) => {
    for (let j = 0; j < size; j++) {
      const i = lessons.length;
      lessons.push({ n: i + 1, ...dated[i], topic, topicIndex: ti, formative: null, summative: i === n - 1 });
    }
    const last = lessons.at(-1);
    if (weeks >= 2 && ti < blocks.length - 1 && size && last && !last.summative) last.formative = ++formative;
  });
  if (weeks >= 2 && blocks.length === 1 && n > 1) lessons[Math.ceil(n / 2) - 1].formative = 1;

  return { lessons, weeks, minutes: mins, totalMinutes: mins * n };
}

/** 'Wed 03 Mar' or 'Wednesday 3 March 2027'. */
export function fmtDate(iso, style = 'short') {
  const d = new Date(`${iso}T00:00:00Z`);
  const opts = style === 'long'
    ? { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }
    : { timeZone: 'UTC', weekday: 'short', day: '2-digit', month: 'short' };
  // Built from parts: browsers differ on the comma after the weekday.
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', opts).formatToParts(d).map((x) => [x.type, x.value]));
  return [p.weekday, p.day, p.month, p.year].filter(Boolean).join(' ');
}
