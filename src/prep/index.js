import { FRONTEND, FE_CATS } from './frontend.js';
import { BACKEND, BE_CATS } from './backend.js';
import { TOOLKIT, TK_CATS } from './toolkit.js';
import { DEMOS } from './demos.jsx';

const withCat = (lessons) => lessons;

export const FRONTEND_CFG = {
  id: 'frontend',
  eyebrow: '🖥️ Frontend Core',
  title: `${FRONTEND.length} frontend topics every full-stack engineer is asked about`,
  intro: 'JavaScript internals, React rendering, the browser and CSS, accessibility and testing. Each topic has the “why interviewers ask”, a short explanation, code, a drill with model answers and a quick check.',
  cats: FE_CATS, lessons: withCat(FRONTEND), demos: DEMOS,
};
export const BACKEND_CFG = {
  id: 'backend',
  eyebrow: '🛠️ Backend, SQL & DevOps',
  title: `${BACKEND.length} backend and delivery fundamentals behind every system you design`,
  intro: 'HTTP and API design, SQL and transactions, choosing a database, Git, Docker, CI/CD, networking and concurrency — the fundamentals that interviews test before and after the system-design round.',
  cats: BE_CATS, lessons: withCat(BACKEND), demos: DEMOS,
};
export const TOOLKIT_CFG = {
  id: 'toolkit',
  eyebrow: '🎯 LLD & Interview Toolkit',
  title: `${TOOLKIT.length} lessons for low-level design, behavioral rounds and interview craft`,
  intro: 'Object-oriented design problems, the STAR method, a story bank, a system-design framework, estimation, negotiation and an 8-week plan. Pair it with your DSA practice for complete coverage.',
  cats: TK_CATS, lessons: withCat(TOOLKIT), demos: DEMOS,
};
