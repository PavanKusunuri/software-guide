import { describe, expect, it } from 'vitest';
import { ICATS, QUESTIONS } from '../realtime/content/index.js';

/* Everything the page formats with rich(): an odd number of ** or ` would show up as raw text */
const richTexts = (x) => [
  x.testing, x.say, x.plain, x.real, x.weak, x.strong,
  ...x.deep.map((d) => d.d), ...x.follow.flatMap((f) => [f.q, f.a]), ...(x.table?.rows.flat() ?? []),
].filter(Boolean);

describe('Real-Time Questions', () => {
  it('has unique ids, consecutive numbers and no empty topic', () => {
    expect(new Set(QUESTIONS.map((x) => x.id)).size).toBe(QUESTIONS.length);
    expect(QUESTIONS.map((x) => x.n)).toEqual(QUESTIONS.map((_, i) => i + 1));
    for (const c of Object.keys(ICATS)) expect(QUESTIONS.some((x) => x.cat === c), c).toBe(true);
  });

  it.each(QUESTIONS.map((x) => [x.id, x]))('%s is complete', (_id, x) => {
    for (const k of ['icon', 'short', 'q', 'testing', 'say', 'plain', 'weak', 'strong']) expect(x[k], k).toBeTruthy();
    expect(x.deep.length).toBeGreaterThan(2);
    expect(x.follow.length).toBeGreaterThan(1);
    if (x.table) for (const r of x.table.rows) expect(r).toHaveLength(x.table.head.length);
    if (x.code) for (const k of ['title', 'lang', 'src']) expect(x.code[k], k).toBeTruthy();
    for (const t of richTexts(x)) {
      expect((t.match(/\*\*/g) ?? []).length % 2, t).toBe(0);
      expect((t.match(/`/g) ?? []).length % 2, t).toBe(0);
    }
  });
});
