import { BEHAVIORAL } from './behavioral.js';
import { CS_OS, CS_NET } from './cs1.js';
import { CS_DB, CS_CONC, CS_API } from './cs2.js';
import { FRONTEND } from './frontend.js';
import { CAREER, FOUNDATIONS } from './misc.js';
import { AGILE } from './agile.js';
import DEEPER_CS from './deeperCs.js';
import DEEPER_FRONTEND from './deeperFrontend.js';
import { FRONTEND_EXTRA, CS_EXTRA } from './extra.js';
import { ASKED } from './behavioralMore/asked.js';
import { COMPANY } from './behavioralMore/company.js';
import { CS_OS2, CS_NET2, CS_CONC2, CS_TX } from './csMore/index.js';
import { CS_JAVA } from './gapFill/java.js';
import { CAREER_ROUNDS } from './gapFill/rounds.js';
import { FOUNDATIONS_AI } from './gapFill/ai.js';

/* Insert new lessons right after an existing one so related topics stay together. */
const after = (list, id, items) => { const i = list.findIndex((l) => l.id === id); return [...list.slice(0, i + 1), ...items, ...list.slice(i + 1)]; };
const FRONTEND_ALL = after(after(FRONTEND, 'rendering-pipeline', FRONTEND_EXTRA.filter((l) => l.id === 'css-layout')), 'react-rendering', FRONTEND_EXTRA.filter((l) => l.id === 'react-hooks'));
FRONTEND_ALL.push(...FRONTEND_EXTRA.filter((l) => l.id === 'typescript-testing'));

/* Adds the longer explanation: `more` on follow-ups, a third item on [term, definition] pairs.
   Newer lessons carry both inline, so what a lesson already has is kept. */
const deepen = (list, more) => list.map((l) => ({
  ...l,
  followups: l.followups.map((f, i) => ({ ...f, more: more[l.id]?.q[i] ?? f.more })),
  terms: l.terms.map(([t, d, m], i) => [t, d, more[l.id]?.t[i] ?? m]),
}));

export const DEFS = {
  behavioral: {
    id: 'behavioral', param: 't', eyebrow: '🗣️ Behavioural interviews', heading: '{n} lessons for the people side of the loop',
    intro: 'STAR, a story bank you can write in, the questions everybody gets, how to survive follow-ups, and preparation for Google, Microsoft, banks and consultancies. Then drill questions aloud against the clock.',
    groups: [{ id: 'method', label: 'Behavioural toolkit', icon: '🗣️', color: '#ff7a59', blurb: 'Structure, stories and the themes interviewers score.' },
      { id: 'asked', label: 'Questions everybody gets', icon: '💬', color: '#46d18c', blurb: 'About yourself, why us, strengths, your best project, feedback, integrity and follow-ups.' },
      { id: 'company', label: 'One company at a time', icon: '🏢', color: '#4cc9f0', blurb: 'Google, Microsoft, banks such as Wells Fargo, consultancies such as Deloitte, and the drill.' }],
    lessons: [...BEHAVIORAL, ...ASKED, ...COMPANY],
  },
  cs: {
    id: 'cs', param: 'c', eyebrow: '🧠 Core computer science', heading: '{n} fundamentals interviewers still ask',
    intro: 'Operating systems, networking, databases, transactions, concurrency with Java programs you can run, Java itself, and API design. Every lesson ends with follow-up questions and a quiz.',
    groups: [
      { id: 'os', label: 'Operating systems', icon: '🖥️', color: '#4cc9f0', blurb: 'System calls, processes, memory, scheduling, IPC, durability and finding problems on Linux.' },
      { id: 'net', label: 'Networking', icon: '🌐', color: '#b57bff', blurb: 'Layers, subnets, TCP in depth, HTTP versions, TLS, DNS, load balancers and troubleshooting.' },
      { id: 'db', label: 'Database internals', icon: '🗄️', color: '#ffb84d', blurb: 'Indexes, LSM vs B-tree, transactions, planning, schema design, replication.' },
      { id: 'tx', label: 'Transactions in practice', icon: '💷', color: '#f4a261', blurb: 'Isolation in real databases, row locks, a correct money transfer and @Transactional.' },
      { id: 'conc', label: 'Concurrency', icon: '🧵', color: '#ff7a59', blurb: 'Races, locks, the Java memory model, thread pools, classic problems and debugging.' },
      { id: 'java', label: 'Java essentials', icon: '☕', color: '#f08a5d', blurb: 'HashMap, strings, JVM memory, collections and generics, and how Spring works.' },
      { id: 'api', label: 'API design', icon: '🔌', color: '#46d18c', blurb: 'REST, idempotency, auth, pagination and caching.' },
    ],
    lessons: deepen([...CS_OS, ...CS_OS2, ...CS_NET, ...CS_NET2, ...CS_DB, ...CS_TX, ...CS_CONC, ...CS_CONC2, ...CS_JAVA, ...CS_API, ...CS_EXTRA], DEEPER_CS),
  },
  frontend: {
    id: 'frontend', param: 'f', eyebrow: '🖥️ Frontend interviews', heading: '{n} frontend design and fundamentals lessons',
    intro: 'A framework for frontend system design, the rendering pipeline, React, state, performance, a news-feed design, accessibility, security and offline.',
    groups: [{ id: 'fsd', label: 'Frontend design & fundamentals', icon: '🖥️', color: '#4cc9f0', blurb: 'What frontend and full-stack loops actually test.' }],
    lessons: deepen(FRONTEND_ALL, DEEPER_FRONTEND),
  },
  career: {
    id: 'career', param: 't', eyebrow: '🎯 Career', heading: '{n} lessons on resumes, interview rounds, offers, study strategy and Agile',
    intro: 'Make your projects defensible, understand each round, explain how your team works, negotiate calmly and study in a way that sticks.',
    groups: [{ id: 'prep', label: 'Before and after the interview', icon: '🎯', color: '#46d18c', blurb: 'The non-technical parts that decide outcomes.' }],
    lessons: [...after(CAREER, 'interview-loop', CAREER_ROUNDS), ...AGILE],
  },
  foundations: {
    id: 'foundations', param: 't', eyebrow: '🧱 Data & infrastructure foundations', heading: '{n} building blocks for design interviews',
    intro: 'Bloom filters, sketches, batch vs stream, object storage, containers, ACID vs BASE, consensus and language models: the topics that come up as deep dives.',
    groups: [
      { id: 'ds', label: 'Probabilistic structures', icon: '🌸', color: '#b57bff', blurb: 'Approximate answers in tiny memory.' },
      { id: 'data', label: 'Data systems', icon: '🌊', color: '#4cc9f0', blurb: 'Processing, storage and consistency choices.' },
      { id: 'infra', label: 'Infrastructure', icon: '📦', color: '#ffb84d', blurb: 'Containers and orchestration.' },
      { id: 'ai', label: 'Language models', icon: '🧩', color: '#4cc9f0', blurb: 'What every engineer is now expected to know about LLMs.' },
    ],
    lessons: [...FOUNDATIONS, ...FOUNDATIONS_AI],
  },
};
