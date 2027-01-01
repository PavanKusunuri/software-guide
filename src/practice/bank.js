/* Builds the practice bank from every lesson's quiz, vocabulary and follow-ups. Derived at runtime so it
   grows automatically when lessons are added. */
import { LESSONS as PLAYBOOK } from '../playbook/content/index.js';
import { SEC_LESSONS } from '../security/content.js';
import { LESSONS as JSP } from '../jsprep/content/index.js';
import { PROBLEMS as DESIGN } from '../problems/content.js';
import { PROBLEMS as LLD, METHOD as LLD_METHOD } from '../lld/content.js';
import { DEFS } from '../lessons/defs.js';
import { SQL_LESSONS } from '../sqlcourse/content.js';

export const SECTIONS = {
  playbook: { label: 'Scaling Playbook', icon: '📘' },
  problems: { label: 'Design Problems', icon: '🧩' },
  lld: { label: 'Machine Coding', icon: '⌨️' },
  sqlcourse: { label: 'SQL Course', icon: '🗃️' },
  security: { label: 'Security', icon: '🛡️' },
  jsprep: { label: 'JS Interviews', icon: '🟨' },
  behavioral: { label: 'Behavioural', icon: '🗣️' },
  cs: { label: 'Core CS & APIs', icon: '🧠' },
  frontend: { label: 'Frontend', icon: '🖥️' },
  career: { label: 'Career', icon: '🎯' },
  foundations: { label: 'Foundations', icon: '🧱' },
};

import XA from './extra/playbookA.js';
import XB from './extra/playbookB.js';
import XC from './extra/playbookC.js';
import XD from './extra/playbookD.js';
import XE from './extra/playbookE.js';
import XF from './extra/playbookF.js';
import XDL3 from './extra/designLld3.js';
import XSJ from './extra/secJs.js';
import XDL from './extra/designLld.js';
import XDL2 from './extra/designLld2.js';
import XCS from './extra/csEtc.js';
import XCORE from './extra/coreRounds.js';

const EXTRA = { playbook: { ...XA, ...XB, ...XC, ...XD, ...XE, ...XF }, ...XSJ, problems: { ...XDL.problems, ...XDL2.problems, ...XDL3 }, lld: { ...XDL.lld, ...XDL2.lld, ...XCORE.lld }, ...XCS, cs: { ...XCS.cs, ...XCORE.cs }, career: { ...XCS.career, ...XCORE.career }, foundations: { ...XCS.foundations, ...XCORE.foundations }, behavioral: { ...XCS.behavioral, ...XCORE.behavioral }, sqlcourse: XCORE.sqlcourse };
/* Deterministic shuffle so correct answers are not always in the same slot, and keys stay stable. */
const seeded = (str) => { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) / 4294967296; }; };
function extraMcq(ep, l) {
  return (EXTRA[ep]?.[l.id] || []).map(([q, options, answer, why], i) => {
    const key = `${ep}:${l.id}:x${i}`;
    const rnd = seeded(key);
    const order = options.map((_, k) => k);
    for (let k = order.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [order[k], order[j]] = [order[j], order[k]]; }
    return { key, ep, id: l.id, title: l.title, q, options: order.map((k) => options[k]), answer: order.indexOf(answer), why };
  });
}

const lessonSources = () => [
  ['playbook', PLAYBOOK], ['security', SEC_LESSONS], ['jsprep', JSP], ['problems', DESIGN], ['lld', [...LLD_METHOD, ...LLD]], ['sqlcourse', SQL_LESSONS],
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
      if (l.quiz?.options?.length >= 3) mcq.push({ key: `${ep}:${l.id}:quiz`, ep, id: l.id, title: l.title, ...l.quiz });
      mcq.push(...extraMcq(ep, l));
      for (const t of l.terms || []) {
        const [term, def] = Array.isArray(t) ? t : [t.t, t.d];
        if (term && def) cards.push({ key: `${ep}:${l.id}:t:${term}`, ep, id: l.id, title: l.title, kind: 'Term', front: `What is "${term}"?`, back: def });
      }
      for (const f of l.followups || []) cards.push({ key: `${ep}:${l.id}:f:${f.q}`, ep, id: l.id, title: l.title, kind: 'Interview question', front: f.q, back: f.hint });
      for (const qa of l.qa || l.interview || []) cards.push({ key: `${ep}:${l.id}:qa:${qa.q}`, ep, id: l.id, title: l.title, kind: 'Interview question', front: qa.q, back: qa.a });
    }
  }
  cache = { mcq, cards, titles, byEp };
  return cache;
}

export const shuffle = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
