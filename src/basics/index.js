import { PART1 } from './lessons1.js';
import { PART2 } from './lessons2.js';

export const GROUPS = [
  { id: 'talk', label: 'How programs talk', icon: '💬', color: '#4cc9f0', blurb: 'What travels between a browser, your server and everything behind it.' },
  { id: 'machine', label: 'Inside the computer', icon: '🖥️', color: '#ff9f43', blurb: 'What a server has, what runs out, and how to measure it.' },
  { id: 'data', label: 'Shapes of data', icon: '📈', color: '#b57bff', blurb: 'The little theory that decides whether something is fast or slow.' },
  { id: 'store', label: 'Keeping data', icon: '🗄️', color: '#3ddc84', blurb: 'Databases, safety and copies you can trust.' },
  { id: 'many', label: 'Many machines', icon: '🕸️', color: '#ff6b81', blurb: 'Growing, failing and running in the cloud.' },
  { id: 'code', label: 'Code and security words', icon: '🧱', color: '#f5c542', blurb: 'The vocabulary of patterns, architectures and security.' },
];

export const BASICS = [...PART1, ...PART2].map((l, i) => ({ ...l, n: i + 1 }));
export const BASICS_BY_ID = Object.fromEntries(BASICS.map((l) => [l.id, l]));
