/* Fails if a topic has no beginner entry, or the beginner layer points at something that does not exist. */
import { LESSONS } from '../src/playbook/content/index.js';
import { SEC_LESSONS } from '../src/security/content.js';
import { TOPICS } from '../src/aws/content/index.js';
import { PATTERNS } from '../src/patterns/index.js';
import { ARCHS } from '../src/arch/content.js';
import { PLAIN } from '../src/basics/plain/index.js';
import { BASICS, BASICS_BY_ID, GROUPS } from '../src/basics/index.js';
import { TERMS, findTerms } from '../src/basics/glossary.js';

const CASE_IDS = ['netflix', 'whatsapp', 'phonepe', 'booking', 'uber', 'youtube', 'instagram']; // CASES in App.jsx
const topics = {
  playbook: LESSONS.map((l) => l.id), security: SEC_LESSONS.map((l) => l.id), aws: TOPICS.map((l) => l.id),
  patterns: PATTERNS.map((l) => l.id), arch: ARCHS.map((l) => l.id), cases: CASE_IDS,
};
const errors = [];
const fail = (m) => errors.push(m);

for (const [area, ids] of Object.entries(topics)) {
  for (const id of ids) {
    const e = PLAIN[area]?.[id];
    if (!e?.p) { fail(`${area}/${id}: no plain-words entry`); continue; }
    if ((area === 'playbook' || area === 'security') && !e.like) fail(`${area}/${id}: no everyday picture`);
    if (!e.pre?.length) fail(`${area}/${id}: no "read first" lesson`);
    for (const pre of e.pre || []) if (!BASICS_BY_ID[pre]) fail(`${area}/${id}: unknown Start Here lesson "${pre}"`);
    for (const s of e.p.split(/(?<=[.?!])\s+/)) if (s.split(/\s+/).length > 32) fail(`${area}/${id}: sentence over 32 words: "${s.slice(0, 50)}…"`);
  }
  for (const id of Object.keys(PLAIN[area])) if (!ids.includes(id)) fail(`${area}/${id}: entry for a topic that does not exist`);
}

for (const l of BASICS) {
  if (!GROUPS.some((g) => g.id === l.group)) fail(`basics/${l.id}: unknown group`);
  if (!(l.quiz.answer >= 0 && l.quiz.answer < l.quiz.options.length)) fail(`basics/${l.id}: quiz answer out of range`);
  for (const { ep, t, p, a } of l.next) {
    const area = ['playbook', 'security', 'aws', 'patterns', 'arch'].includes(ep) ? ep : 'cases';
    const id = area === 'cases' ? ep : t || p || a;
    if (!topics[area].includes(id)) fail(`basics/${l.id}: link to missing topic ${ep}/${id}`);
  }
}

const forms = new Set();
for (const t of TERMS) {
  if (t.basics && !BASICS_BY_ID[t.basics]) fail(`glossary "${t.name}": unknown lesson "${t.basics}"`);
  for (const f of t.forms) { if (forms.has(f)) fail(`glossary: "${f}" defined twice`); forms.add(f); }
  if (!findTerms(`a ${t.name} b`).length) fail(`glossary "${t.name}": never matches its own name`);
}

if (errors.length) { console.error(errors.join('\n')); console.error(`\n${errors.length} problem(s)`); process.exit(1); }
console.log(`OK: ${Object.values(topics).flat().length} topics have plain words; ${BASICS.length} Start Here lessons; ${TERMS.length} glossary terms.`);
