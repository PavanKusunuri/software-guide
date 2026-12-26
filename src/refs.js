/* Links between sections. A reference is "kind:id" (for example "playbook:raft", "q:twitter") or the name of a section. */
import { LESSONS } from './playbook/content/index.js';
import { PATTERNS } from './patterns/index.js';
import { SEC_LESSONS } from './security/content.js';
import { ARCHS } from './arch/content.js';
import { QUESTIONS } from './interview/questions/index.js';
import { GUIDES } from './interview/guides.js';
import { OOD } from './interview/ood.js';
import { PAPERS } from './library/papers.js';

const CASES = { netflix: ['🎬', 'Netflix'], whatsapp: ['💬', 'WhatsApp'], phonepe: ['💸', 'PhonePe'], booking: ['🎟️', 'Ticket booking'], uber: ['🚕', 'Uber'], youtube: ['▶️', 'YouTube'], instagram: ['📸', 'Instagram'] };
const PLACES = { playbook: ['📘', 'Scaling Playbook'], arch: ['🏗️', 'Architectures'], aws: ['☁️', 'AWS Visual Guide'], patterns: ['🧩', 'Design Patterns'], security: ['🔐', 'Cyber Security'], cases: ['🏛️', 'Case Studies'] };
const TABS = { framework: ['🧭', 'Interview method'], roadmaps: ['🗓️', 'Study plans'], flashcards: ['🃏', 'Flashcards'], questions: ['🎯', 'Design questions'], guides: ['⚖️', 'X or Y?'], ood: ['🧩', 'Object design'] };

const KINDS = {
  playbook: { what: 'Lesson', list: LESSONS, params: (id) => ({ ep: 'playbook', t: id }) },
  pattern: { what: 'Pattern', list: PATTERNS, params: (id) => ({ ep: 'patterns', p: id }) },
  security: { what: 'Security', list: SEC_LESSONS, params: (id) => ({ ep: 'security', t: id }) },
  arch: { what: 'Architecture', list: ARCHS, params: (id) => ({ ep: 'arch', a: id }) },
  q: { what: 'Question', list: QUESTIONS, params: (id) => ({ ep: 'interview', tab: 'questions', id }) },
  guide: { what: 'X or Y?', list: GUIDES, params: (id) => ({ ep: 'interview', tab: 'guides', id }) },
  ood: { what: 'Object design', list: OOD, params: (id) => ({ ep: 'interview', tab: 'ood', id }) },
  paper: { what: 'Landmark', list: PAPERS, params: (id) => ({ ep: 'library', tab: 'papers', id }) },
};

export function resolve(ref) {
  const [kind, id] = ref.split(':');
  if (!id) return PLACES[ref] ? { ref, what: 'Section', icon: PLACES[ref][0], label: PLACES[ref][1], params: { ep: ref === 'cases' ? 'netflix' : ref } } : null;
  if (kind === 'case') return CASES[id] ? { ref, what: 'Case study', icon: CASES[id][0], label: CASES[id][1], params: { ep: id } } : null;
  if (kind === 'section') return TABS[id] ? { ref, what: 'Section', icon: TABS[id][0], label: TABS[id][1], params: { ep: 'interview', tab: id } } : null;
  const x = KINDS[kind]?.list.find((i) => i.id === id);
  return x ? { ref, what: KINDS[kind].what, icon: x.icon, label: x.title || x.name, params: KINDS[kind].params(id) } : null;
}

/* Everything that points to a reference, for "practise this" links under a lesson */
export const usedIn = (ref) => [
  ...QUESTIONS.filter((x) => x.links.includes(ref)).map((x) => `q:${x.id}`),
  ...GUIDES.filter((x) => x.links.includes(ref)).map((x) => `guide:${x.id}`),
  ...PAPERS.filter((x) => x.links.includes(ref)).map((x) => `paper:${x.id}`),
];

export function openRef(params) {
  const u = new URL(location.href); u.search = ''; u.hash = '';
  Object.entries(params).forEach(([k, v]) => u.searchParams.set(k, v));
  history.pushState(null, '', u);
  window.dispatchEvent(new Event('scalelab:go'));
}
