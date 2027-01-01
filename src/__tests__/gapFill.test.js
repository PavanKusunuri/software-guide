/* The simulators in lessons/gapFill must behave as the lessons say. */
import { describe, it, expect } from 'vitest';
import { INDEX } from 'virtual:site-index';
import * as G from '../lessons/gapFill/logic.js';
import { FOUNDATIONS_AI } from '../lessons/gapFill/ai.js';

const fill = (keys, bad) => keys.reduce((m, k) => G.mapPut(m, k, bad), G.emptyMap);
const abc = (n) => Array.from({ length: n }, (_, i) => `key${i}`);

describe('HashMap', () => {
  it('hashes like Java, including the famous collision', () => { expect(G.javaHash('Aa')).toBe(2112); expect(G.javaHash('BB')).toBe(2112); expect(G.javaHash('polygenelubricants')).toBe(-2147483648); });
  it('grows with the 13th entry and keeps everything findable', () => {
    expect(fill(abc(12)).cap).toBe(16); const m = fill(abc(13)); expect(m.cap).toBe(32); abc(13).forEach((k) => expect(G.mapGet(m, k).found).toBe(true));
  });
  it('works with a constant hash code, only slowly', () => { expect(G.mapGet(fill(abc(10), true), 'key9', true)).toMatchObject({ found: true, steps: 10 }); });
  it('finds a changed key under neither name', () => { const m = G.mapMutate(fill(['Maya', 'Sam']), 'Maya', 'Max'); expect(G.mapGet(m, 'Maya').found).toBe(false); expect(G.mapGet(m, 'Max').found).toBe(false); });
});

it('CPU work stops scaling at the cores, waiting work does not', () => {
  expect(G.workers({ kind: 'thread', n: 8, cores: 4, io: false }).speed).toBe(4); expect(G.workers({ kind: 'proc', n: 8, cores: 4, io: true }).speed).toBeCloseTo(8);
});

it('one lost packet holds back the later ones in TCP and none in UDP', () => {
  const r = G.packets([3], 100); expect(r.filter((p) => !p.lost && p.tcp > p.arrive).map((p) => p.n)).toEqual([4, 5, 6, 7, 8]);
  expect(r.filter((p) => p.udp === null).map((p) => p.n)).toEqual([3]); r.filter((p) => !p.lost).forEach((p) => expect(p.udp - p.sent).toBe(50));
});

it('only 3NF stores the city once, and only 2NF and 3NF survive a deleted order', () => {
  expect(G.FORMS.map((f) => G.count(f, 'Delhi'))).toEqual([2, 3, 2, 1]);
  expect(G.FORMS.map((f) => G.knowsPrice(G.withoutOrder(f, '102'), '400'))).toEqual([false, false, true, true]);
});

it('history grows with every turn unless it is cut', () => {
  expect(G.inputTokens(20, 0, 'all') - G.SYSTEM - G.QUESTION).toBe(19 * G.TURN);
  expect(G.inputTokens(50, 0, 'last')).toBe(G.inputTokens(20, 0, 'last')); expect(G.chatTotal(20, 0, 'summary')).toBeLessThan(G.chatTotal(20, 0, 'all'));
});

it('review findings point at real lines, and project links at real pages', () => {
  const lines = G.FINDINGS.flatMap((f) => f.lines); expect(new Set(lines).size).toBe(lines.length); lines.forEach((l) => expect(G.DIFF[l - 1]).toBeTruthy());
  const keys = new Set(INDEX.map((i) => i.key)); G.TECH.forEach((t) => expect(keys.has(`${t.to[0]}:${t.to[1]}`), t.id).toBe(true));
});

it('the invoice example accepts good data, asks again, and then gives up', async () => {
  const readInvoice = new Function(`${FOUNDATIONS_AI[0].example.code.src}; return readInvoice;`)();
  const say = (...a) => { let i = 0; return async () => a[Math.min(i++, a.length - 1)]; };
  expect(await readInvoice('x', say('{"total":5,"currency":"INR"}'))).toEqual({ total: 5, currency: 'INR' });
  expect(await readInvoice('x', say('Sure!', '{"total":null,"currency":"USD"}'))).toEqual({ total: null, currency: 'USD' });
  expect(await readInvoice('x', say('{"total":"5","currency":"INR"}'))).toBe(null);
});
