import { PRODUCTION } from './production.js';
import { DESIGN } from './design.js';
import { FRONTEND } from './frontend.js';
import { BACKEND } from './backend.js';
import { STORY } from './story.js';
import { PRODUCTION2, DESIGN2 } from './more1.js';
import { FRONTEND2, BACKEND2, STORY2 } from './more2.js';
import { REACT3 } from './react3.js';
import { NODE3 } from './node3.js';
import { JS4 } from './js4.js';
import { REACT4, NODE4, BACKEND4 } from './web4.js';
import { AWS4 } from './aws4.js';
import { DATA4 } from './data4.js';
import { DEVOPS4, PRODUCTION4, DESIGN4 } from './ops4.js';
import { TS5 } from './ts5.js';
import { PY5 } from './py5.js';
import { SYSTEM5 } from './system5.js';
import { DATA6 } from './data6.js';
import { AWS6 } from './aws6.js';
import { DEVOPS6 } from './devops6.js';
import { JS7 } from './js7.js';
import { REACT7 } from './react7.js';
import { NODE7 } from './node7.js';
import { TS8 } from './ts8.js';
import { PY8 } from './py8.js';
import { SYSTEM8 } from './system8.js';
import { PLAIN } from './plain.js';
import { MORE_DEEP, MORE_FOLLOW } from './deeper.js';
import { FOLLOW_JS } from './deeper-js.js';
import { FOLLOW_FRONTEND } from './deeper-frontend.js';
import { FOLLOW_BACKEND } from './deeper-backend.js';
import { FOLLOW_NODE } from './deeper-node.js';
import { FOLLOW_PYTHON } from './deeper-python.js';
import { FOLLOW_AWS } from './deeper-aws.js';
import { FOLLOW_DEVOPS } from './deeper-devops.js';
import { FOLLOW_DESIGN } from './deeper-design.js';

export const ICATS = {
  production: { id: 'production', label: 'Production situations', icon: '🚨', color: '#ff7a59', blurb: 'Something is broken and people are waiting. How do you think under pressure?' },
  design: { id: 'design', label: 'Design & tech choices', icon: '🏗️', color: '#b57bff', blurb: 'Why this and not that? Every choice needs a reason and a price.' },
  system: { id: 'system', label: 'System design', icon: '🧭', color: '#e76fa0', blurb: 'The design was fine until it grew. What breaks first, and what do you change?' },
  js: { id: 'js', label: 'JavaScript', icon: '🟨', color: '#e0b93a', blurb: 'Real bugs with a short explanation, if you know how the language works.' },
  ts: { id: 'ts', label: 'TypeScript', icon: '🔷', color: '#4f8fd9', blurb: 'Types that prevent real bugs, and the places where they cannot.' },
  frontend: { id: 'frontend', label: 'React & frontend', icon: '⚛️', color: '#4cc9f0', blurb: 'Beyond the syntax: what really happens, and why the screen is slow.' },
  backend: { id: 'backend', label: 'Backend & security', icon: '🛡️', color: '#3ddc84', blurb: 'Attackers, race conditions and data that must never leak.' },
  node: { id: 'node', label: 'Node.js in production', icon: '🟢', color: '#4f9d3a', blurb: 'It worked on your laptop. What happens with real traffic, restarts and errors?' },
  python: { id: 'python', label: 'Python', icon: '🐍', color: '#6fae5c', blurb: 'Shared lists, blocked event loops and jobs that fail without a word.' },
  data: { id: 'data', label: 'Databases & caching', icon: '🗄️', color: '#5b8def', blurb: 'Slow queries, locks and copies that are a moment behind.' },
  aws: { id: 'aws', label: 'AWS', icon: '☁️', color: '#ff9f43', blurb: 'Permissions, networks, bills, and what happens when one part scales and another does not.' },
  devops: { id: 'devops', label: 'DevOps & delivery', icon: '🚢', color: '#2bb5a8', blurb: 'Containers, pipelines and Git, on the day they do not work.' },
  story: { id: 'story', label: 'Your experience', icon: '🎙️', color: '#f5c542', blurb: 'The questions where nobody else can give the answer for you.' },
};

/* Older backend questions that belong in the Node.js group */
const NODE_IDS = ['node-event-loop'];

/* Design questions about running systems, written before the System design group existed */
const SYSTEM_IDS = ['cricbuzz-live-score', 'large-file-upload', 'when-to-shard', 'kafka-consumer-lag', 'ten-times-traffic', 'trip-booking-saga', 'notify-million-users'];
const ALL_DESIGN = [...DESIGN, ...DESIGN2, ...DESIGN4];

const tag = (cat, list) => list.map((x) => ({ ...x, cat }));

/* Extra follow-ups by question id. One id belongs in one file only: a later file would replace it */
export const FOLLOW_FILES = [MORE_FOLLOW, FOLLOW_JS, FOLLOW_FRONTEND, FOLLOW_BACKEND, FOLLOW_NODE, FOLLOW_PYTHON, FOLLOW_AWS, FOLLOW_DEVOPS, FOLLOW_DESIGN];
const EXTRA_FOLLOW = Object.assign({}, ...FOLLOW_FILES);

export const QUESTIONS = [
  ...tag('production', [...PRODUCTION, ...PRODUCTION2, ...PRODUCTION4]),
  ...tag('design', ALL_DESIGN.filter((x) => !SYSTEM_IDS.includes(x.id))),
  ...tag('system', [...ALL_DESIGN.filter((x) => SYSTEM_IDS.includes(x.id)), ...SYSTEM5, ...SYSTEM8]),
  ...tag('js', [...JS4, ...JS7]),
  ...tag('ts', [...TS5, ...TS8]),
  ...tag('frontend', [...FRONTEND, ...FRONTEND2, ...REACT3, ...REACT4, ...REACT7]),
  ...tag('backend', [...BACKEND.filter((x) => !NODE_IDS.includes(x.id)), ...BACKEND2, ...BACKEND4]),
  ...tag('node', [...BACKEND.filter((x) => NODE_IDS.includes(x.id)), ...NODE3, ...NODE4, ...NODE7]),
  ...tag('python', [...PY5, ...PY8]),
  ...tag('data', [...DATA4, ...DATA6]),
  ...tag('aws', [...AWS4, ...AWS6]),
  ...tag('devops', [...DEVOPS4, ...DEVOPS6]),
  ...tag('story', [...STORY, ...STORY2]),
].map((x, i) => ({
  ...x,
  n: i + 1,
  plain: x.plain ?? PLAIN[x.id],
  deep: [...x.deep, ...(MORE_DEEP[x.id] ?? [])],
  follow: [...x.follow, ...(EXTRA_FOLLOW[x.id] ?? [])],
}));

export const Q_BY_ID = Object.fromEntries(QUESTIONS.map((x) => [x.id, x]));

/* What separates a 7-year candidate from a 3-year one, whatever the question */
export const RULES = [
  { t: 'Ask before you answer', d: 'One or two short questions about scale, users or limits. Then state your assumptions and go.' },
  { t: 'Answer first, details second', d: 'Give the conclusion in one or two sentences. The interviewer will choose where to go deeper.' },
  { t: 'Name the price', d: 'Every choice costs something. Say what you give up and when you would choose differently.' },
  { t: 'Say “I don’t know” well', d: '“I have not used that. I would expect it to work like this, and I would check it by…” is a strong answer.' },
];
