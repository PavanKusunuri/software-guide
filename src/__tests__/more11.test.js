/* Lesson 148 makes claims about its simulator. These tests hold the simulator to them. */
import { describe, it, expect } from 'vitest';
import { runOrder } from '../playbook/demos/models12.js';
import { LESSONS } from '../playbook/content/index.js';
import { DEMOS } from '../playbook/demos/index.js';
import XF from '../practice/extra/playbookF.js';
import { PLAIN } from '../basics/plain/index.js';

describe('lesson 148', () => {
  it('is complete', () => {
    const l = LESSONS.find((x) => x.id === 'workflow-engines');
    expect(l.n).toBe(148);
    expect([l.idea.length, l.steps.length, l.tryIt.length, l.terms.length, l.use.length, l.watch.length]).toEqual([3, 4, 4, 3, 3, 3]);
    expect(DEMOS[l.id]).toBeTruthy();
    expect(PLAIN.playbook[l.id]).toBeTruthy();
    expect(l.followups.length === 3 && l.followups.every((f) => f.more)).toBe(true);
    expect(l.terms.every((t) => t.more)).toBe(true);
    expect(XF[l.id]).toHaveLength(2);
  });
});

describe('the order simulator does what the lesson says', () => {
  it('plain code that crashes during the wait leaves a paid order stuck', () => {
    expect(runOrder({ engine: false, crashAt: 3 })).toMatchObject({ status: 'stuck', charges: 1 });
  });
  it('an engine carries on after a crash at any step', () => {
    for (let crashAt = 1; crashAt <= 5; crashAt += 1) expect(runOrder({ crashAt })).toMatchObject({ status: 'completed', charges: 1, emails: 1 });
  });
  it('an unrecorded step runs again, and only the key stops a second charge', () => {
    expect(runOrder({ crashAt: 2, recorded: false }).charges).toBe(1);
    expect(runOrder({ crashAt: 2, recorded: false, idempotent: false }).charges).toBe(2);
    expect(runOrder({ crashAt: 5, recorded: false, idempotent: false }).emails).toBe(2);
    expect(runOrder({ crashAt: 3, recorded: false, idempotent: false }).charges).toBe(1);
  });
  it('a shipment that fails for good is compensated', () => {
    expect(runOrder({ shipFails: true })).toMatchObject({ status: 'refunded', charges: 1, refunds: 1, emails: 0 });
    expect(runOrder({ engine: false, shipFails: true }).status).toBe('refunded');
  });
});
