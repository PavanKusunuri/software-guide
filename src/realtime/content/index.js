import { PRODUCTION } from './production.js';
import { DESIGN } from './design.js';
import { FRONTEND } from './frontend.js';
import { BACKEND } from './backend.js';
import { STORY } from './story.js';
import { PRODUCTION2, DESIGN2 } from './more1.js';
import { FRONTEND2, BACKEND2, STORY2 } from './more2.js';
import { PLAIN } from './plain.js';

export const ICATS = {
  production: { id: 'production', label: 'Production situations', icon: '🚨', color: '#ff7a59', blurb: 'Something is broken and people are waiting. How do you think under pressure?' },
  design: { id: 'design', label: 'Design & tech choices', icon: '🏗️', color: '#b57bff', blurb: 'Why this and not that? Every choice needs a reason and a price.' },
  frontend: { id: 'frontend', label: 'React & frontend', icon: '⚛️', color: '#4cc9f0', blurb: 'Beyond the syntax: what really happens, and why the screen is slow.' },
  backend: { id: 'backend', label: 'Backend & security', icon: '🛡️', color: '#3ddc84', blurb: 'Attackers, race conditions and one very busy thread.' },
  story: { id: 'story', label: 'Your experience', icon: '🎙️', color: '#f5c542', blurb: 'The questions where nobody else can give the answer for you.' },
};

const tag = (cat, list) => list.map((x) => ({ ...x, cat }));

export const QUESTIONS = [
  ...tag('production', [...PRODUCTION, ...PRODUCTION2]),
  ...tag('design', [...DESIGN, ...DESIGN2]),
  ...tag('frontend', [...FRONTEND, ...FRONTEND2]),
  ...tag('backend', [...BACKEND, ...BACKEND2]),
  ...tag('story', [...STORY, ...STORY2]),
].map((x, i) => ({ ...x, n: i + 1, plain: PLAIN[x.id] }));

export const Q_BY_ID = Object.fromEntries(QUESTIONS.map((x) => [x.id, x]));

/* What separates a 7-year candidate from a 3-year one, whatever the question */
export const RULES = [
  { t: 'Ask before you answer', d: 'One or two short questions about scale, users or limits. Then state your assumptions and go.' },
  { t: 'Answer first, details second', d: 'Give the conclusion in one or two sentences. The interviewer will choose where to go deeper.' },
  { t: 'Name the price', d: 'Every choice costs something. Say what you give up and when you would choose differently.' },
  { t: 'Say “I don’t know” well', d: '“I have not used that. I would expect it to work like this, and I would check it by…” is a strong answer.' },
];
