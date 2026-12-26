import { describe, expect, it } from 'vitest';
import { MODULES } from './index.js';
import { ANSWERS } from './answers.js';
import { NOTE } from '../../scripts/fesd-public.mjs';

// Format check for the FESD interview answers (see docs/fesd/PLAN.md).
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const BANNED_HOSTS = ['lodash.com', 'developer.chrome.com', 'webpack.js.org', 'medium.com'];

describe('FESD answers', () => {
  it('cover every topic of every module', () => {
    for (const mod of MODULES) {
      expect(Object.keys(ANSWERS[mod.id] || {}).length, mod.id).toBe(mod.topics.length);
    }
  });

  for (const mod of MODULES) {
    describe(mod.id, () => {
      for (const t of mod.topics) {
        it(`#${t.n} ${t.title} is complete and follows the source rules`, () => {
          const a = ANSWERS[mod.id][t.n];
          expect(a, 'answer exists').toBeTruthy();
          expect(norm(a.title).startsWith(norm(t.title)), `title "${a.title}" matches "${t.title}"`).toBe(true);
          for (const k of ['plain', 'say']) expect(a[k], k).toBeTruthy();
          expect(a.tradeoffs.length, 'tradeoffs').toBeGreaterThan(0);
          expect(a.followups.length, 'followups').toBe(3);
          for (const f of a.followups) { expect(f.q).toBeTruthy(); expect(f.text).toBeTruthy(); }
          expect(a.sources.length, 'sources').toBeGreaterThan(0);
          // The page hides an empty example, but research notes must never reach visitors.
          expect(typeof a.example, 'example').toBe('string');
          for (const s of [a.plain, a.say, a.example, ...a.tradeoffs, ...a.followups.map((f) => f.text), ...a.sources]) {
            expect(s.match(NOTE)?.[0], s).toBeUndefined();
          }
          const all = JSON.stringify(a);
          expect(all.includes('\u2014'), 'no em dashes').toBe(false);
          const links = all.match(/https?:\/\/[^\s)"\\]+/g) || [];
          for (const l of links) for (const h of BANNED_HOSTS) expect(l.includes(h), `${l} uses banned host ${h}`).toBe(false);
        });
      }
    });
  }
});
