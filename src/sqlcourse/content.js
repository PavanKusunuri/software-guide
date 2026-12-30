import { SQL1 } from './content1.js';
import { SQL2 } from './content2.js';
import { SQL3 } from './content3.js';

export const SQL_CATS = {
  basics: { id: 'basics', label: 'Read data', icon: '🔎', color: '#4cc9f0', blurb: 'Ask the database questions: SELECT, filter, sort and limit.' },
  summarise: { id: 'summarise', label: 'Summarise', icon: '📊', color: '#3ddc84', blurb: 'Counts, totals, averages and one-line-per-group reports.' },
  change: { id: 'change', label: 'Change & design', icon: '🛠️', color: '#f5c542', blurb: 'Insert, update, delete — and design tables that reject bad data.' },
  combine: { id: 'combine', label: 'Combine tables', icon: '🔗', color: '#b57bff', blurb: 'JOINs, finding what is missing, and queries inside queries.' },
  advanced: { id: 'advanced', label: 'Level up', icon: '🚀', color: '#ff7a59', blurb: 'CASE, window functions, indexes and transactions.' },
  interview: { id: 'interview', label: 'Interview patterns', icon: '🎤', color: '#ff6fa5', blurb: 'Nth highest, top N per group, duplicates, streaks, running totals, trees, pivots and slow queries.' },
};
export const SQL_LESSONS = [...SQL1, ...SQL2, ...SQL3].sort((a, b) => a.n - b.n);
