/* Library: 20 landmark systems in order of time, then three reading lists. One id per page: /library/<id>. */
import { PAPERS } from './papers.js';

export const LIB_GROUPS = [
  { id: 'landmarks', label: 'Landmark systems', icon: '🏛️', color: '#ffd166', blurb: 'The papers and projects behind the tools you use: what problem each solved and what it gave up for that.' },
  { id: 'reading', label: 'Reading lists', icon: '📚', color: '#4cc9f0', blurb: 'Engineering articles by topic, company blogs, books and courses, with every link tested where possible.' },
];

const landmarks = [...PAPERS].sort((a, b) => a.year - b.year || a.title.localeCompare(b.title))
  .map((p) => ({ ...p, cat: 'landmarks', tagline: `${p.by}, ${p.year}. ${p.problem}` }));

const reading = [
  { id: 'articles', cat: 'reading', icon: '📰', title: 'Engineering articles by topic', tagline: 'How real teams solved it, and sometimes what went wrong.' },
  { id: 'blogs', cat: 'reading', icon: '✍️', title: 'Company engineering blogs', tagline: 'The best free source about real systems.' },
  { id: 'books', cat: 'reading', icon: '📖', title: 'Books, courses & references', tagline: 'When you want to go further than this guide.' },
];

export const LIBRARY = [...landmarks, ...reading].map((x, i) => ({ ...x, n: i + 1 }));
