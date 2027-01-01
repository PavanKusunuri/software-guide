/* The lessons for the core interview rounds: links, quizzes, depth, practice questions, plan and the spoken drill. */
import { describe, it, expect } from 'vitest';
import { INDEX } from 'virtual:site-index';
import { TITLES } from 'virtual:site-titles';
import { SECTIONS } from '../nav/routes.js';
import { DEFS } from '../lessons/defs.js';
import { METHOD } from '../lld/content.js';
import { OOD3 } from '../lld/dataE.js';
import { SQL3 } from '../sqlcourse/content3.js';
import { ASKED } from '../lessons/behavioralMore/asked.js';
import { COMPANY } from '../lessons/behavioralMore/company.js';
import * as MORE from '../lessons/csMore/index.js';
import { CS_JAVA } from '../lessons/gapFill/java.js';
import { CAREER_ROUNDS } from '../lessons/gapFill/rounds.js';
import { FOUNDATIONS_AI } from '../lessons/gapFill/ai.js';
import EXTRA from '../practice/extra/coreRounds.js';
import { getBank } from '../practice/bank.js';
import { CURRICULUM } from '../interview/plan.js';
import { DRILL, DRILL_THEMES } from '../lessons/behavioralMore/questions.js';
import { clock, nextQuestion, timing } from '../lessons/behavioralMore/pick.js';

/* Tabs inside a page: real addresses, but not separate entries in the search index. */
const TABS = ['interview:cheats', 'gitcicd:workflows', 'gitcicd:deploy'];
const KEYS = new Set([...INDEX.map((i) => i.key), ...TABS]);
const dead = (links = []) => links.filter(([ep, id]) => !SECTIONS[ep] || (id && !KEYS.has(`${ep}:${id}`))).map((l) => l.join(':'));
const words = (...s) => s.filter(Boolean).join(' ').split(/\s+/).length;
const CS = Object.values(MORE).flat();
const GAPS = [...CS_JAVA, ...CAREER_ROUNDS, ...FOUNDATIONS_AI];
const NEW = [...GAPS, ...CS, ...METHOD, ...ASKED, ...COMPANY, ...OOD3, ...SQL3];

describe('lessons for the core rounds', () => {
  it.each(Object.values(DEFS).flatMap((d) => d.lessons.map((l) => [`${d.id}/${l.id}`, l])))('%s links lead somewhere', (_, l) => { expect(dead(l.related)).toEqual([]); });
  it.each(NEW.map((l) => [l.id, l]))('%s has a complete quiz that explains every wrong answer', (_, l) => {
    const { options, answer, notes, why } = l.quiz;
    expect(new Set(options).size).toBe(4); expect(why).toBeTruthy(); expect(notes).toHaveLength(4);
    notes.forEach((n, i) => expect(Boolean(n), `note ${i}`).toBe(i !== answer));
    expect(dead(l.related)).toEqual([]);
  });
  it.each([...GAPS, ...CS, ...METHOD, ...ASKED, ...COMPANY, ...OOD3, ...SQL3].map((l) => [l.id, l]))('%s answers its follow-up questions fully', (_, l) => {
    const qs = l.followups || l.interview;
    expect(qs.length).toBeGreaterThanOrEqual(2);
    qs.forEach((f) => expect(words(f.hint, f.more, f.a), f.q).toBeGreaterThanOrEqual(40));
  });
  it('practice questions belong to lessons and are well formed', () => {
    const { byEp } = getBank();
    Object.entries(EXTRA).forEach(([ep, ids]) => Object.entries(ids).forEach(([id, list]) => {
      expect(byEp[ep], `${ep}:${id}`).toContain(id);
      list.forEach(([q, options, answer, why]) => { expect(new Set(options).size, q).toBe(4); expect(options[answer], q).toBeTruthy(); expect(why, q).toBeTruthy(); });
    }));
    NEW.forEach((l) => expect(getBank().mcq.filter((m) => m.id === l.id).length, l.id).toBeGreaterThanOrEqual(2));
  });
  it('every stop in the study plan exists, once', () => {
    const keys = CURRICULUM.map(([ep, id]) => `${ep}:${id}`);
    expect(keys.filter((k, i) => keys.indexOf(k) !== i)).toEqual([]);
    expect(CURRICULUM.filter(([ep, id]) => !['interview', 'cases'].includes(ep) && !TITLES[ep]?.[id]).map((c) => c.slice(0, 2).join(':'))).toEqual([]);
  });
});

describe('question drill', () => {
  it('has unique questions with a known theme', () => {
    expect(new Set(DRILL.map((x) => x.q)).size).toBe(DRILL.length);
    DRILL.forEach((x) => { expect(DRILL_THEMES[x.theme], x.q).toBeTruthy(); expect(x.looking && x.next, x.q).toBeTruthy(); });
  });
  it('brings back weak answers first, then new ones, then the oldest', () => {
    const list = [{ q: 'a' }, { q: 'b' }, { q: 'c' }];
    expect(nextQuestion(list, { a: { ok: false, at: 1 } }, 'b', () => 0).q).toBe('a');
    expect(nextQuestion(list, { a: { ok: false, at: 1 } }, 'b', () => 0.9).q).toBe('c');
    expect(nextQuestion(list, { a: { ok: true, at: 5 }, b: { ok: true, at: 2 }, c: { ok: true, at: 9 } }, 'c').q).toBe('b');
    expect(nextQuestion([{ q: 'a' }], {}, 'a').q).toBe('a');
    expect(clock(125)).toBe('2:05'); expect(timing(90)).toBe('Good length.'); expect(timing(200)).toMatch(/^Long/);
  });
});
