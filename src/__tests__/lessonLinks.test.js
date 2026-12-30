import { describe, it, expect } from 'vitest';
import { lessonsOfSection } from '../nav/LessonLinks.jsx';

const meta = { 'aws:cloud-fundamentals': ['Cloud fundamentals', '', 1], 'aws:ecr': ['ECR', ''], 'arch:layered': ['Layered', '', 1] };

describe('lesson links', () => {
  it('lists only the section\'s lessons, linking the first to the section page', () => {
    expect(lessonsOfSection('aws', meta)).toEqual([
      { item: 'cloud-fundamentals', title: 'Cloud fundamentals', href: '/aws' },
      { item: 'ecr', title: 'ECR', href: '/aws/ecr' },
    ]);
  });

  it('is empty for a section without lessons', () => {
    expect(lessonsOfSection('netflix', meta)).toEqual([]);
  });
});
