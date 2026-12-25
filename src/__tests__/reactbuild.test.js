import { describe, expect, it } from 'vitest';
import { RB_LESSONS, RB_CATS } from '../reactbuild/content.js';
import { addTags, moveCard, rollbackCard, insertNode, removeNode, visibleRows, h, diff } from '../reactbuild/logic.js';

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
