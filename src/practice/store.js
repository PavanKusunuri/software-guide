/* Practice progress, stored in this browser only (localStorage). */
const KEY = 'scalelab.practice.v1';
const empty = () => ({ stats: {}, cards: {}, mocks: [], explain: {}, flaws: {}, canvas: {} });

export const load = () => { try { return { ...empty(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return empty(); } };
export const save = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ } };
const update = (fn) => { const s = load(); fn(s); save(s); return s; };

/* Drill answers are tracked per section and per lesson. */
export const recordAnswer = (ep, id, ok) => update((s) => {
  for (const k of [ep, `${ep}:${id}`]) {
    const t = s.stats[k] || { seen: 0, correct: 0 };
    t.seen += 1; if (ok) t.correct += 1; t.last = Date.now();
    s.stats[k] = t;
  }
});

/* Leitner boxes: 0 = new/missed (due now), then 1, 3, 7, 21 day gaps. */
export const GAPS = [0, 1, 3, 7, 21];
const DAY = 86400000;
export const gradeCard = (key, knew) => update((s) => {
  const c = s.cards[key] || { box: 0 };
  c.box = knew ? Math.min(GAPS.length - 1, c.box + 1) : 0;
  c.due = Date.now() + GAPS[c.box] * DAY;
  c.reviews = (c.reviews || 0) + 1;
  s.cards[key] = c;
});
export const isDue = (s, key) => { const c = s.cards[key]; return !c || c.due <= Date.now(); };

export const recordScore = (bucket, key, score) => update((s) => { s[bucket][key] = { score, at: Date.now() }; });
export const recordMock = (entry) => update((s) => { s.mocks = [...s.mocks.slice(-19), { ...entry, at: Date.now() }]; });
