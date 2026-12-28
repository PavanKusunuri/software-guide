import { describe, expect, it } from 'vitest';
import { FE_CATS, FE_QUESTIONS } from '../feqa/content/index.js';
import { FE_DEMOS } from '../feqa/demos/index.js';

const LEVELS = ['Common', 'Deeper', 'Curveball'];

describe('Frontend Scenario Questions', () => {
  it('has 15 questions, numbered in order, with unique ids', () => {
    expect(FE_QUESTIONS.map((q) => q.n)).toEqual(Array.from({ length: 15 }, (_, i) => i + 1));
    expect(new Set(FE_QUESTIONS.map((q) => q.id)).size).toBe(15);
  });

  it.each(FE_QUESTIONS.map((q) => [q.id, q]))('%s is complete', (id, q) => {
    expect(FE_CATS[q.cat]).toBeTruthy();
    expect(FE_DEMOS[id]).toBeTypeOf('function');
    for (const k of ['icon', 'title', 'question', 'quick', 'testing']) expect(q[k]).toBeTruthy();
    for (const k of ['tryIt', 'explain', 'terms', 'steps', 'good', 'avoid']) expect(q[k].length).toBeGreaterThan(0);
    expect(q.code.src).toBeTruthy();
    expect(q.follow).toHaveLength(5);
    for (const f of q.follow) {
      expect(LEVELS).toContain(f.level);
      expect(f.q && f.a).toBeTruthy();
      expect(f.points.length).toBeGreaterThan(0);
    }
    expect(new Set(q.quiz.options).size).toBe(4);
    expect(q.quiz.options[q.quiz.answer]).toBeTruthy();
    expect(q.quiz.why).toBeTruthy();
  });
});
