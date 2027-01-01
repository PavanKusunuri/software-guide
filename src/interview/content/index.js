import { DB } from './db.js';
import { LLD } from './lld.js';
import { OS } from './os.js';
import { NET } from './net.js';
import { SYS1 } from './sys1.js';
import { SYS2 } from './sys2.js';
import { BEHAVE } from './behave.js';

export const IV_CATS = {
  db: { id: 'db', label: 'Database fundamentals', icon: '🗄️', color: '#3ddc84', blurb: 'Transactions, isolation, locks, SQL and data modelling: asked in almost every backend interview.' },
  lld: { id: 'lld', label: 'Low-level design', icon: '🧱', color: '#ff7a59', blurb: 'Turn a vague prompt like “design a parking lot” into clean classes that survive change.' },
  os: { id: 'os', label: 'OS & concurrency', icon: '🧵', color: '#f5c542', blurb: 'Processes, threads, locks, memory and the event loop: what really happens when code runs.' },
  net: { id: 'net', label: 'Networking & APIs', icon: '🌐', color: '#4cc9f0', blurb: 'From typing a URL to choosing between REST, gRPC and GraphQL.' },
  sys: { id: 'sys', label: 'System design questions', icon: '📐', color: '#b57bff', blurb: 'A repeatable method, the maths, and the classic questions worked end to end.' },
  behave: { id: 'behave', label: 'Behavioural', icon: '🗣️', color: '#ff5fa2', blurb: 'Tell clear, honest stories about your own work, including the ones that went badly.' },
};

/* Spread the right answers over A–D, so the position never gives them away. */
const ORDERED = new Set(['sd-method', 'consistent-hashing', 'star']); // options that only read well in order
function spread(lesson) {
  if (ORDERED.has(lesson.id)) return lesson;
  const options = [...lesson.quiz.options];
  const from = lesson.quiz.answer; const to = (lesson.n * 3) % 4;
  [options[from], options[to]] = [options[to], options[from]];
  return { ...lesson, quiz: { ...lesson.quiz, options, answer: to } };
}

export const IV_LESSONS = [...DB, ...LLD, ...OS, ...NET, ...SYS1, ...SYS2, ...BEHAVE].sort((a, b) => a.n - b.n).map(spread);
