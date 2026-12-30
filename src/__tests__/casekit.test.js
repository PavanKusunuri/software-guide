import { describe, expect, test } from 'vitest';
import { defaults, missionMet, simulate } from '../casekit/sim.js';
import { ROWS } from '../cases/list.js';
import { SECTIONS } from '../nav/routes.js';
import hotstar from '../cases/hotstar/study.js';
import amazon from '../cases/amazon/study.js';
import spotify from '../cases/spotify/study.js';
import discord from '../cases/discord/study.js';
import dropbox from '../cases/dropbox/study.js';
import chatgpt from '../cases/chatgpt/study.js';
import swiggy from '../cases/swiggy/study.js';
import zerodha from '../cases/zerodha/study.js';
import dream11 from '../cases/dream11/study.js';
import aadhaar from '../cases/aadhaar/study.js';
import netflix from '../cases/netflix/study.js';

const STUDIES = [hotstar, amazon, spotify, discord, dropbox, chatgpt, swiggy, zerodha, dream11, aadhaar];
const JITTER = [0.96, 1, 1.04];
const RANK = ['smooth', 'degraded', 'down'];

/** Follow the "add servers" advice until the simulator has no more. */
function follow(sim, cfg, event) {
  let c = cfg;
  for (let i = 0; i < 40; i++) {
    const { bottleneck: b } = simulate(sim, c, event, 1.04);
    if (!b?.fix) return c;
    c = { ...c, [b.fix.key]: b.fix.value };
  }
  return c;
}
const wins = (sim, m, cfg) => JITTER.every((j) => missionMet(m, cfg, simulate(sim, cfg, m.event, j)));
const switches = (sim) => Array.from({ length: 1 << sim.toggles.length }, (_, b) => Object.fromEntries(sim.toggles.map((t, i) => [t.key, !!((b >> i) & 1)])));

describe.each(STUDIES)('$name', ({ id, sim, parts, traces, src, quiz, ...rest }) => {
  test('has a page', () => expect(SECTIONS[id]).toBeTruthy());

  test('the diagram, definitions, flow and journeys use the same boxes', () => {
    expect(Object.keys(parts).sort()).toEqual(Object.keys(sim.nodes).sort());
    const flow = sim.flow(defaults(sim), null);
    expect(Object.keys(flow.edges).sort()).toEqual(sim.edges.map((e) => `${e.from}-${e.to}`).sort());
    expect(Object.keys(flow.tiers).every((k) => sim.parts[k])).toBe(true);
    traces.forEach((t) => t.steps.forEach((s) => expect(parts[s.node], s.title).toBeTruthy()));
  });

  test('starts healthy', () => {
    const worst = Math.max(...JITTER.map((j) => RANK.indexOf(simulate(sim, defaults(sim), null, j).status)));
    expect(RANK[worst]).toBe('smooth');
  });

  test.each(sim.missions)('mission "$title" can be won', (m) => {
    const start = { ...defaults(sim), load: m.load, ...m.set };
    expect(switches(sim).some((s) => wins(sim, m, follow(sim, { ...start, ...s }, m.event)))).toBe(true);
  });

  test('quiz answers and sources exist', () => {
    quiz.forEach((q) => expect(q.options[q.answer], q.q).toBeTruthy());
    const check = (o) => {
      if (!o || typeof o !== 'object') return;
      if (Array.isArray(o.src)) {
        o.src.forEach((k) => expect(src[k], k).toBeTruthy());
        if (o.level === 'documented' || o.level === 'reported') expect(o.src.length, o.title ?? o.label ?? o.q).toBeGreaterThan(0);
      }
      Object.values(o).forEach(check);
    };
    check({ parts, ...rest });
  });
});

test('the comparison only lists real sections', () => {
  ROWS.forEach((r) => expect(SECTIONS[r.id], r.id).toBeTruthy());
  expect(ROWS.map((r) => r.id)).toContain(netflix.id);
});
