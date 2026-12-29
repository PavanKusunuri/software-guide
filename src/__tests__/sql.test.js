/* Runs every SQL Course query on the real SQLite engine the page uses: starters, solutions, alternative answers. */
import { describe, it, expect, beforeAll } from 'vitest';
import initSqlJs from 'sql.js';
import { SEED } from '../sqlcourse/seed.js';
import { SQL_CATS, SQL_LESSONS } from '../sqlcourse/content.js';

let SQL;
beforeAll(async () => { SQL = await initSqlJs(); });
const result = (ch, sql) => {
  const db = new SQL.Database();
  try {
    db.exec(SEED);
    const out = db.exec(sql); const set = (ch.verify ? db.exec(ch.verify) : out).at(-1);
    const rows = (set?.values || []).map((r) => JSON.stringify(r.map((v) => (typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v))));
    return { columns: set?.columns.length, rows: ch.ordered ? rows : rows.sort() };
  } finally { db.close(); }
};
const answers = (l) => l.challenges.map((c) => result(c, c.solution).rows.map((r) => JSON.parse(r)));

describe('SQL Course', () => {
  it('has unique ids and numbers in known groups', () => {
    expect(new Set(SQL_LESSONS.map((l) => l.id)).size).toBe(SQL_LESSONS.length);
    expect(SQL_LESSONS.map((l) => l.n)).toEqual(SQL_LESSONS.map((_, i) => i + 1));
    SQL_LESSONS.forEach((l) => expect(SQL_CATS[l.cat], l.id).toBeTruthy());
  });
  it.each(SQL_LESSONS.map((l) => [l.id, l]))('%s: the starter runs, every solution returns rows, alternatives agree', (_, l) => {
    expect(() => result({}, l.starter)).not.toThrow();
    l.challenges.forEach((c) => {
      const want = result(c, c.solution);
      expect(want.columns, c.q).toBeGreaterThan(0);
      expect(want.rows.length, c.q).toBeGreaterThan(0);
      (c.also || []).forEach((sql) => expect(result(c, sql), sql).toEqual(want));
    });
  });
  it('gives the answers you get by reading the tables', () => {
    const by = (id) => answers(SQL_LESSONS.find((l) => l.id === id));
    expect(by('nth-highest')).toEqual([[[8200]], [['Omar', 7800], ['Raj', 7800]], [['Engineering', 8200], ['Management', 9500], ['Sales', 6900], ['Support', 4200]]]);
    expect(by('duplicates')[1]).toEqual([[1, 'asha@mail.com'], [2, 'ben@mail.com'], [4, 'chen@mail.com']]);
    expect(by('gaps-islands')[0]).toEqual([[1, '2024-05-01', '2024-05-03', 3], [1, '2024-05-05', '2024-05-06', 2], [2, '2024-05-01', '2024-05-01', 1], [2, '2024-05-03', '2024-05-06', 4], [4, '2024-05-02', '2024-05-02', 1], [8, '2024-05-04', '2024-05-05', 2]]);
    expect(by('gaps-islands')[1]).toEqual([[1], [2]]);
    expect(by('recursive-cte')[2]).toEqual([['Sara'], ['Omar'], ['Maya']]);
    expect(by('classic-joins')[0]).toEqual([['Sara', 8200, 'Omar', 7800]]);
    expect(by('classic-joins')[3]).toEqual([[6900]]);
  });
});
