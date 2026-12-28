import { ASKED } from './asked.js';
import { MORE_Q } from './more.js';
import { LESSONS } from '../playbook/content/index.js';
import { SEC_LESSONS } from '../security/content.js';

export const QCATS = {
  incident: { id: 'incident', label: 'Something is broken', icon: '🚨', color: '#ff7a59', blurb: 'Outages, slow systems and bugs that only appear in production.' },
  security: { id: 'security', label: 'Under attack', icon: '🛡️', color: '#f5c542', blurb: 'Abuse, bots and protecting real users.' },
  design: { id: 'design', label: 'Design under pressure', icon: '📐', color: '#4cc9f0', blurb: 'Make it correct and ready before the problem arrives.' },
  people: { id: 'people', label: 'About you', icon: '🧑‍💻', color: '#b57bff', blurb: 'Stories about your own work, choices and mistakes.' },
};

export const QUESTIONS = [...ASKED, ...MORE_Q].map((q, i) => ({ ...q, n: i + 1 }));
export const Q_BY_ID = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));

/* ['pb', 'cdn'] → a link to that lesson; lesson numbers come from the lessons themselves */
const SOURCES = {
  pb: { ep: 'playbook', icon: '📘', list: LESSONS },
  sec: { ep: 'security', icon: '🔐', list: SEC_LESSONS },
};
export function lessonLink([src, id]) {
  const s = SOURCES[src];
  const l = s.list.find((x) => x.id === id);
  return l && { href: `?ep=${s.ep}&t=${l.n}`, icon: s.icon, title: l.title };
}

/* Works for almost any "what if X breaks?" question */
export const FRAMEWORK = [
  { t: 'Clarify', d: '"Is it all users or some? Since when?" One or two questions, then start.' },
  { t: 'Limit the damage', d: 'Get users working again before you look for the cause. Tell people.' },
  { t: 'Narrow it down', d: 'What changed? Which layer? Each check should cut the problem in half.' },
  { t: 'Fix and verify', d: 'One change at a time, checked with real user traffic.' },
  { t: 'Prevent', d: 'A test, an alert or a limit, so it cannot happen quietly again.' },
];

export const TIPS = [
  { t: 'Answer first, details second', d: 'Give the 30-second version, then ask "Would you like me to go deeper on any part?"' },
  { t: 'Think out loud', d: 'They cannot give credit for silent thinking. Say what you are checking and what each result would tell you.' },
  { t: 'Say what you do not know', d: '"I have not used that tool, but I would look for…" is a strong answer. Bluffing falls apart at the first follow-up.' },
  { t: 'Prepare five stories', d: 'A hard bug, a mistake, a conflict, a result you are proud of, and something you learned fast. They cover most questions about you.' },
];
