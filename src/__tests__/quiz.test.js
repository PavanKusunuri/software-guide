import { describe, expect, it } from 'vitest';
import { LESSONS } from '../playbook/content/index.js';
import { TOPICS } from '../aws/content/index.js';
import { SEC_LESSONS } from '../security/content.js';
import { GIT } from '../gitcicd/lessonsGit.js';
import { CI } from '../gitcicd/lessonsCI.js';
import { getBank } from '../practice/bank.js';
import { ARCHS } from '../arch/content.js';
import { EXPLAIN } from '../arch/explain.js';

const all = [['playbook', LESSONS], ['aws', TOPICS], ['security', SEC_LESSONS]]
  .flatMap(([sec, list]) => list.map((l) => [`${sec}/${l.id}`, l.quiz]))
  .concat(ARCHS.map((a) => [`arch/${a.id}`, EXPLAIN[a.id].quiz]))
  .concat([...GIT, ...CI].flatMap((l) => l.quiz.map((q, i) => [`gitcicd/${l.id}#${i + 1}`, q])));

describe('lesson quizzes', () => {
  it.each(all)('%s is well formed', (_, q) => {
    expect(q.options.length).toBeGreaterThanOrEqual(3);
    expect(q.options.length).toBeLessThanOrEqual(4);
    expect(new Set(q.options).size).toBe(q.options.length);
    expect(q.options[q.answer]).toBeTruthy();
    expect(q.why).toBeTruthy();
    expect(q.notes).toHaveLength(q.options.length);
    q.notes.forEach((n, i) => expect(Boolean(n)).toBe(i !== q.answer));
  });

  it('every Playbook and Security quiz reaches the practice drills', () => {
    const keys = new Set(getBank().mcq.map((m) => m.key));
    for (const l of LESSONS) expect(keys.has(`playbook:${l.id}:quiz`)).toBe(true);
    for (const l of SEC_LESSONS) expect(keys.has(`security:${l.id}:quiz`)).toBe(true);
  });
});
