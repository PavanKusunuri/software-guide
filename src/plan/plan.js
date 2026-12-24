import { TOPICS } from './topics.js';

/* Dates are plain 'YYYY-MM-DD' strings in the user's own time zone. UTC is used only to count days. */
const num = (d) => { const [y, m, x] = d.split('-').map(Number); return Date.UTC(y, m - 1, x) / 864e5; };
export const addDays = (d, n) => new Date((num(d) + n) * 864e5).toISOString().slice(0, 10);
export const daysBetween = (a, b) => num(b) - num(a);
export const today = (now = new Date()) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

export const CODING_SHARE = 1 / 3;
const MAX_DAYS = 90;

export function priority(t, role, level) {
  const p = t.pri[role];
  if (!p) return 0;
  if (t.lvl === 'jr') return level === 'senior' ? Math.min(3, p + 1) : p;
  if (t.lvl === 'sr') return level === 'junior' ? p + 1 : level === 'senior' ? Math.max(1, p - 1) : p; // 4 = left out
  return p;
}

/* Must-know topics first. Inside one priority, sections are mixed so no week is all React or all databases. */
export function rank(role, level) {
  const out = [];
  for (const pri of [1, 2, 3]) {
    const items = TOPICS.filter((t) => priority(t, role, level) === pri);
    const total = {}; const seen = {};
    items.forEach((t) => { total[t.ep] = (total[t.ep] || 0) + 1; });
    out.push(...items.map((t, i) => { seen[t.ep] = (seen[t.ep] || 0) + 1; return { t, i, at: (seen[t.ep] - 0.5) / total[t.ep] }; })
      .sort((a, b) => a.at - b.at || a.i - b.i).map(({ t }) => ({ ...t, p: pri })));
  }
  return out;
}

/* Study days get topics; every 7th day and the last day are for review. The interview day itself is free. */
export function buildPlan({ role, level, start, date, hours, skip = [] }) {
  const total = Math.max(1, Math.min(MAX_DAYS, daysBetween(start, date)));
  const minutes = hours * 60;
  const coding = Math.round((minutes * CODING_SHARE) / 5) * 5;
  const study = minutes - coding;
  const days = Array.from({ length: total }, (_, i) => ({ n: i + 1, date: addDays(start, i), review: total >= 3 && (i === total - 1 || (i % 7 === 6 && i < total - 2)), items: [] }));
  const open = days.filter((d) => !d.review);
  const all = rank(role, level).filter((t) => !skip.includes(t.key));

  const room = open.length * study;
  const picked = []; let used = 0;
  for (const t of all) { if (used + t.min > room) break; picked.push(t); used += t.min; }
  // Spread evenly, by the middle of each topic. With time to spare, days get lighter instead of the plan ending early.
  const perDay = Math.min(study, used / open.length) || 1;
  let at = 0;
  for (const t of picked) { open[Math.min(open.length - 1, Math.floor((at + t.min / 2) / perDay))].items.push(t); at += t.min; }

  const must = all.filter((t) => t.p === 1);
  return { days, coding, study, left: all.slice(picked.length), must: must.length, mustIn: picked.filter((t) => t.p === 1).length, mustMinutes: must.reduce((s, t) => s + t.min, 0) };
}
