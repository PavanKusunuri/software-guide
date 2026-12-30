import { afterEach, describe, expect, it, vi } from 'vitest';
import { RB_LESSONS, RB_CATS } from '../reactbuild/content.js';
import { addTags, moveCard, rollbackCard, insertNode, removeNode, visibleRows, h, diff, seatStatus, holdSeat, releaseSeat, expireHolds, buySeat, visibleRange, throttle, applyCursor, prunePresence, impact } from '../reactbuild/logic.js';

describe('React machine coding lessons', () => {
  it('ids are unique and numbered in order', () => {
    expect(new Set(RB_LESSONS.map((l) => l.id)).size).toBe(RB_LESSONS.length);
    expect(RB_LESSONS.map((l) => l.n)).toEqual(RB_LESSONS.map((_, i) => i + 1));
  });

  it.each(RB_LESSONS.map((l) => [l.id, l]))('%s is complete', (_, l) => {
    expect(RB_CATS[l.cat]).toBeTruthy();
    for (const f of ['icon', 'title', 'tagline', 'question', 'say']) expect(l[f]).toBeTruthy();
    for (const f of ['why', 'idea', 'terms', 'steps', 'use', 'watch', 'followUps', 'tryIt']) expect(l[f].length).toBeGreaterThan(0);
    expect(l.code.src).toBeTruthy();
    const q = l.quiz;
    expect(q.options[q.answer]).toBeTruthy();
    expect(q.why).toBeTruthy();
    expect(q.notes).toHaveLength(q.options.length);
    q.notes.forEach((n, i) => expect(Boolean(n)).toBe(i !== q.answer));
  });
});

describe('tag input rules', () => {
  it('splits, trims and rejects duplicates and overflow', () => {
    expect(addTags(['React'], ' css , react,, html ', 3).tags).toEqual(['React', 'css', 'html']);
    expect(addTags(['a', 'b'], 'B, c, d', 3).rejected).toHaveLength(2);
  });
});

describe('kanban rollback', () => {
  const start = [{ id: 'a', col: 'todo', v: 0 }, { id: 'b', col: 'todo', v: 0 }];
  it('puts back only the failed card', () => {
    const moved = moveCard(moveCard(start, 'a', 'done'), 'b', 'doing');
    expect(rollbackCard(moved, 'a', 'todo', 1).map((c) => c.col)).toEqual(['todo', 'doing']);
  });
  it('does nothing if the card has moved again', () => {
    const moved = moveCard(moveCard(start, 'a', 'doing'), 'a', 'done');
    expect(rollbackCard(moved, 'a', 'todo', 1)[0].col).toBe('done');
  });
});

describe('file tree', () => {
  const tree = [{ id: 'src', name: 'src', children: [{ id: 'a', name: 'a.js' }] }, { id: 'docs', name: 'docs', children: [] }];
  it('inserts without mutating and keeps untouched branches', () => {
    const next = insertNode(tree, 'src', { id: 'lib', name: 'lib', children: [] });
    expect(next[0].children.map((n) => n.name)).toEqual(['lib', 'a.js']);
    expect(tree[0].children).toHaveLength(1);
    expect(next[1]).toBe(tree[1]);
  });
  it('removes a nested node, and returns the same array if there is nothing to remove', () => {
    expect(removeNode(tree, 'a')[0].children).toEqual([]);
    expect(removeNode(tree, 'nope')).toBe(tree);
  });
  it('lists only visible rows', () => {
    expect(visibleRows(tree, new Set()).map((r) => r.node.id)).toEqual(['src', 'docs']);
    expect(visibleRows(tree, new Set(['src'])).map((r) => r.node.id)).toEqual(['src', 'a', 'docs']);
  });
});

describe('virtual DOM diff', () => {
  const list = (keyed, ...names) => h('ul', null, ...names.map((n) => h('li', keyed ? { key: n } : null, n)));
  const ops = (a, b) => diff(a, b).map((o) => o.op);
  it('finds nothing to do for equal trees', () => expect(ops(list(true, 'a'), list(true, 'a'))).toEqual([]));
  it('without keys, an insert at the top rewrites every row', () => expect(ops(list(false, 'a', 'b'), list(false, 'x', 'a', 'b'))).toEqual(['TEXT', 'TEXT', 'CREATE']));
  it('with keys, it is a single create', () => expect(ops(list(true, 'a', 'b'), list(true, 'x', 'a', 'b'))).toEqual(['CREATE']));
  it('moves and removes keyed rows', () => expect(ops(list(true, 'a', 'b', 'c'), list(true, 'c', 'a'))).toEqual(['MOVE', 'REMOVE']));
  it('replaces a changed type and updates attributes', () => {
    expect(ops(h('div', null, 'x'), h('p', null, 'x'))).toEqual(['REPLACE']);
    expect(ops(h('a', { href: '/1', title: 't' }), h('a', { href: '/2' }))).toEqual(['PROPS', 'PROPS']);
  });
});

describe('seat holds', () => {
  const empty = { holds: {}, sold: new Set() };
  it('refuses a seat someone else holds, until it expires', () => {
    const w = holdSeat(empty, 'a', 'ann', 0, 100).world;
    expect(holdSeat(w, 'a', 'bob', 50, 100).ok).toBe(false);
    expect(holdSeat(w, 'a', 'bob', 100, 100).ok).toBe(true);
  });
  it('does not extend a hold that is picked again', () => {
    const w = holdSeat(empty, 'a', 'ann', 0, 100).world;
    expect(holdSeat(w, 'a', 'ann', 90, 100).world.holds.a.until).toBe(100);
  });
  it('sells only while the hold is alive', () => {
    const w = holdSeat(empty, 'a', 'ann', 0, 100).world;
    expect(buySeat(w, 'a', 'ann', 101).ok).toBe(false);
    const sold = buySeat(w, 'a', 'ann', 99);
    expect(seatStatus(sold.world, 'a', 'bob', 200)).toBe('sold');
  });
  it('expires and releases', () => {
    const w = holdSeat(empty, 'a', 'ann', 0, 100).world;
    expect(expireHolds(w, 50)).toBe(w);
    expect(expireHolds(w, 100).holds).toEqual({});
    expect(releaseSeat(w, 'a', 'bob')).toBe(w);
  });
  it('renders only what is in view', () => expect(visibleRange(300, 270, 30, 100)).toEqual([8, 21]));
});

describe('live cursors', () => {
  afterEach(() => vi.useRealTimers());
  it('throttles and still delivers the last position', () => {
    vi.useFakeTimers();
    const got = [];
    const send = throttle((x) => got.push(x), 50);
    send(1); send(2); send(3);
    vi.advanceTimersByTime(60);
    expect(got).toEqual([1, 3]);
  });
  it('ignores late messages and drops quiet peers', () => {
    const peers = applyCursor({}, { id: 'a', seq: 2, x: 1 }, 1000);
    expect(applyCursor(peers, { id: 'a', seq: 1, x: 9 }, 1001)).toBe(peers);
    expect(prunePresence(peers, 2000, 2500)).toBe(peers);
    expect(prunePresence(peers, 4000, 2500)).toEqual({});
  });
});

describe('shared button impact', () => {
  const app = { usesType: true, usesLink: false, setsSize: false };
  it('breaks, warns or waits depending on how the change ships', () => {
    expect(impact(app, 'rename', 'edit')).toBe('broken');
    expect(impact(app, 'rename', 'compat')).toBe('warns');
    expect(impact(app, 'rename', 'major')).toBe('old');
    expect(impact(app, 'default', 'edit')).toBe('changed');
    expect(impact(app, 'remove', 'edit')).toBe('ok');
  });
});
