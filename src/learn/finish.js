import { ENRICH } from './enrich.js';

/* Deep-dive lessons (`more`) each name the lesson they follow (`after`, null = first). */
const ordered = (t, more) => more.reduce((list, l) => {
  const at = l.after === null ? 0 : list.findIndex((x) => x.id === l.after) + 1;
  if (l.after !== null && at === 0) throw new Error(`${t.id}/${l.id}: unknown "after" lesson ${l.after}`);
  return [...list.slice(0, at), l, ...list.slice(at)];
}, t.lessons);

/* Numbers lessons in order and wires a track together. `answers` holds the second paragraph for each interview answer. */
export const finish = (t, answers, more = []) => ({
  ...t,
  ep: `dev-${t.id}`,
  lessons: ordered(t, more).map((l, i) => ({
    ...l,
    ...(ENRICH[`${t.id}/${l.id}`] || {}),
    interview: l.interview.map((x, k) => ({ ...x, more: answers[l.id]?.[k] })),
    n: i + 1,
  })),
});
