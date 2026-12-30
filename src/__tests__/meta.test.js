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
