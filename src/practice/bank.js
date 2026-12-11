/* Builds the practice bank from every lesson's quiz, vocabulary and follow-ups. Derived at runtime so it
   grows automatically when lessons are added. */
import { LESSONS as PLAYBOOK } from '../playbook/content/index.js';
import { SEC_LESSONS } from '../security/content.js';
import { LESSONS as JSP } from '../jsprep/content/index.js';
import { PROBLEMS as DESIGN } from '../problems/content.js';
import { PROBLEMS as LLD } from '../lld/content.js';
import { DEFS } from '../lessons/defs.js';

export const SECTIONS = {
  playbook: { label: 'Scaling Playbook', icon: '📘' },
  problems: { label: 'Design Problems', icon: '🧩' },
  lld: { label: 'Machine Coding', icon: '⌨️' },
  security: { label: 'Security', icon: '🛡️' },
  jsprep: { label: 'JS Interviews', icon: '🟨' },
  behavioral: { label: 'Behavioural', icon: '🗣️' },
  cs: { label: 'Core CS & APIs', icon: '🧠' },
  frontend: { label: 'Frontend', icon: '🖥️' },
  career: { label: 'Career', icon: '🎯' },
  foundations: { label: 'Foundations', icon: '🧱' },
};

const lessonSources = () => [
  ['playbook', PLAYBOOK], ['security', SEC_LESSONS], ['jsprep', JSP], ['problems', DESIGN], ['lld', LLD],
  ...Object.values(DEFS).map((d) => [d.id, d.lessons]),
];

let cache = null;
export function getBank() {
  if (cache) return cache;
  const mcq = [], cards = [], titles = {}, byEp = {};
  for (const [ep, list] of lessonSources()) {
    byEp[ep] = list.map((l) => l.id);
    for (const l of list) {
      titles[`${ep}:${l.id}`] = l.title;
      if (l.quiz?.options?.length === 4) mcq.push({ key: `${ep}:${l.id}:quiz`, ep, id: l.id, title: l.title, ...l.quiz });
      for (const t of l.terms || []) {
        const [term, def] = Array.isArray(t) ? t : [t.t, t.d];
        if (term && def) cards.push({ key: `${ep}:${l.id}:t:${term}`, ep, id: l.id, title: l.title, kind: 'Term', front: `What is "${term}"?`, back: def });
      }
      for (const f of l.followups || []) cards.push({ key: `${ep}:${l.id}:f:${f.q}`, ep, id: l.id, title: l.title, kind: 'Interview question', front: f.q, back: f.hint });
      for (const qa of l.qa || []) cards.push({ key: `${ep}:${l.id}:qa:${qa.q}`, ep, id: l.id, title: l.title, kind: 'Interview question', front: qa.q, back: qa.a });
    }
  }
  cache = { mcq, cards, titles, byEp };
  return cache;
}

export const shuffle = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
