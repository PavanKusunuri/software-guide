import { describe, it, expect, beforeEach } from 'vitest';
import { bookmarks, recent, toggleBookmark, visit, clearRecent, doneCounts, migrateStorage, pageKey, parseKey, RECENT_MAX } from '../nav/store.js';
import { doneRows } from '../site/doneRows.js';
import { SECTIONS } from '../nav/routes.js';

const memory = () => {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k),
    key: (i) => [...m.keys()][i] ?? null, get length() { return m.size; },
  };
};

beforeEach(() => {
  globalThis.localStorage = memory();
  globalThis.window = { dispatchEvent: () => true };
});

describe('saved and recently viewed pages', () => {
  it('round-trips a page key', () => {
    expect(parseKey(pageKey('playbook', 'redis-cache'))).toEqual({ ep: 'playbook', item: 'redis-cache' });
    expect(parseKey(pageKey('uber'))).toEqual({ ep: 'uber', item: null });
  });

  it('adds and removes a bookmark', () => {
    expect(toggleBookmark('playbook/cdn')).toBe(true);
    expect(toggleBookmark('uber')).toBe(true);
    expect(bookmarks()).toEqual(['uber', 'playbook/cdn']);
    expect(toggleBookmark('uber')).toBe(false);
    expect(bookmarks()).toEqual(['playbook/cdn']);
  });

  it('keeps recent pages newest first, without repeats, up to the limit', () => {
    for (let i = 0; i < RECENT_MAX + 3; i++) visit(`playbook/l${i}`);
    visit('playbook/l5');
    expect(recent()).toHaveLength(RECENT_MAX);
    expect(recent()[0]).toBe('playbook/l5');
    expect(new Set(recent()).size).toBe(RECENT_MAX);
    clearRecent();
    expect(recent()).toEqual([]);
  });

  it('ignores damaged or unknown entries, as an imported code could hold anything', () => {
    localStorage.setItem('scalelab.bookmarks', JSON.stringify(['nope/x', 'toString', 5, 'cs/dns']));
    expect(bookmarks()).toEqual(['cs/dns']);
    localStorage.setItem('scalelab.recent', '{not json');
    expect(recent()).toEqual([]);
  });
});

describe('completion', () => {
  it('counts every done list and nothing else', () => {
    localStorage.setItem('scalelab.playbook.done', '["a","b"]');
    localStorage.setItem('scalelab.learn.css', '["x"]');
    localStorage.setItem('scalelab.sql.quiz', '["q"]');
    localStorage.setItem('scalelab.bookmarks', '["uber"]');
    expect(doneCounts().reduce((n, [, c]) => n + c, 0)).toBe(4);
  });

  it('names each row and drops a total the count has passed', () => {
    const rows = doneRows([['scalelab.playbook.done', 2], ['scalelab.learn.css', 1], ['scalelab.lld.done', 40]], SECTIONS, { playbook: 137, 'dev-css': 10, lld: 32 });
    expect(rows.map((r) => [r.name, r.total])).toEqual([['HTML & CSS Fundamentals', 10], ['Machine Coding', null], ['Scaling Playbook', 137]]);
  });

  it('moves the unprefixed Git progress under the site prefix, keeping both', () => {
    localStorage.setItem('gc-done', '["a","b"]');
    localStorage.setItem('scalelab.gitcicd.done', '["b","c"]');
    migrateStorage();
    expect(JSON.parse(localStorage.getItem('scalelab.gitcicd.done')).sort()).toEqual(['a', 'b', 'c']);
    expect(localStorage.getItem('gc-done')).toBeNull();
    migrateStorage();
    expect(JSON.parse(localStorage.getItem('scalelab.gitcicd.done'))).toHaveLength(3);
  });
});
