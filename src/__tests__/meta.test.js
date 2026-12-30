import { describe, it, expect } from 'vitest';
import { pageMeta } from '../nav/meta.js';

/* The build's `virtual:site-meta` flags each section's first lesson with a third element. */
const lessons = { 'aws:cloud-fundamentals': ['Cloud fundamentals', 'sub', 1], 'aws:ecr': ['ECR', 'sub'] };

describe('canonical paths', () => {
  it('points a section\'s first lesson at the section page, which shows the same content', () => {
    const m = pageMeta('aws', 'cloud-fundamentals', lessons);
    expect(m.path).toBe('/aws');
    expect(m.title).toContain('Cloud fundamentals');
  });

  it('keeps every other lesson and section page as its own original', () => {
    expect(pageMeta('aws', 'ecr', lessons).path).toBe('/aws/ecr');
    expect(pageMeta('aws').path).toBe('/aws');
  });
});

describe('lesson titles and descriptions', () => {
  const l = {
    'dev-js:promises': ['Promises', 'Later.'], 'js:promises': ['Promises', 'Later.'],
    'arch:cqrs': ['CQRS (Command Query Responsibility Segregation) with a very long name', 'x'.repeat(200)],
  };
  it('tells the Fundamentals lesson apart from the Deep Dive one', () => {
    expect(pageMeta('dev-js', 'promises', l).title).not.toBe(pageMeta('js', 'promises', l).title);
    expect(pageMeta('dev-js', 'promises', l).description).not.toBe(pageMeta('js', 'promises', l).description);
  });
  it('keeps titles and descriptions within what a search result shows', () => {
    const m = pageMeta('arch', 'cqrs', l);
    expect(m.title).not.toContain('ScaleLab');
    expect(m.description.length).toBeLessThanOrEqual(160);
  });
  it('adds the section to a very short subtitle', () => {
    expect(pageMeta('js', 'promises', l).description).toBe('Later. From JavaScript Deep Dive on ScaleLab.');
  });
});
