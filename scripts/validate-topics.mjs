/* Checks every Dev Fundamentals lesson and AWS topic, and the answer length in the Playbook, Core CS and Frontend too: `node scripts/validate-topics.mjs`.
   Catches what the build cannot: a step that highlights a missing line, sets an unknown panel, or moves a packet to an unknown box. */
import { TRACKS, ANSWERS } from '../src/learn/tracks.js';
import { TOPICS, AWS_CATS, BIG_PICTURE } from '../src/aws/content/index.js';
import { PARTS_MORE } from '../src/aws/content/deepParts.js';
import { LESSONS, DEEPER } from '../src/playbook/content/index.js';
import { DEFS } from '../src/lessons/defs.js';
import DEEPER_CS from '../src/lessons/deeperCs.js';
import DEEPER_FRONTEND from '../src/lessons/deeperFrontend.js';
import { ANSWERS_MORE } from '../src/aws/content/deepAnswers.js';

const bad = [];
const fail = (where, msg) => bad.push(`${where}: ${msg}`);
const need = (where, o, fields) => fields.forEach((f) => { if (o[f] === undefined || o[f] === '' || (Array.isArray(o[f]) && !o[f].length)) fail(where, `missing ${f}`); });
const quiz = (where, q) => { if (!q?.q || !q.options || q.options.length < 3 || !(q.answer in q.options) || !q.why) fail(where, 'bad quiz'); };
const unique = (where, ids) => ids.forEach((id, i) => { if (ids.indexOf(id) !== i) fail(where, `duplicate id ${id}`); });

/* No one-line answers: the short text plus its `more` paragraph must reach a minimum number of words. */
const MIN = { answer: 45, part: 30 };
const words = (...s) => s.filter(Boolean).join(' ').split(/\s+/).length;
const deepEnough = (w, list, min, text) => list.forEach((x, i) => { const n = words(x[text], x.more); if (n < min) fail(w, `${text}[${i}] has only ${n} words (minimum ${min})`); });
const lined = (w, more, items) => { if (more?.length !== items.length) fail(w, `${more?.length ?? 0} deeper texts for ${items.length} items`); };
const known = (w, more, ids) => Object.keys(more).forEach((id) => { if (!ids.includes(id)) fail(w, `deeper texts for unknown id ${id}`); });

for (const t of TRACKS) {
  known(t.id, ANSWERS[t.id], t.lessons.map((l) => l.id));
  unique(t.name, t.lessons.map((l) => l.id));
  for (const l of t.lessons) {
    const w = `${t.id || t.name}/${l.id}`;
    need(w, l, ['cat', 'icon', 'title', 'tagline', 'covers', 'definition', 'realWorld', 'problem', 'sim', 'idea', 'remember', 'pitfalls', 'code', 'interview', 'quiz']);
    quiz(w, l.quiz);
    lined(w, ANSWERS[t.id][l.id], l.interview);
    deepEnough(w, l.interview, MIN.answer, 'a');
    for (const s of l.sim?.sims || [l.sim]) {
      const lines = (s.code || '').split('\n').length;
      const panels = (s.panels || []).map((p) => p.id);
      s.steps.forEach((st, i) => {
        if (!st.say) fail(w, `${s.label} step ${i} says nothing`);
        [st.l ?? []].flat().forEach((n) => { if (n > lines) fail(w, `${s.label} step ${i}: line ${n} of ${lines}`); });
        Object.keys(st.set || {}).forEach((k) => { if (!panels.includes(k)) fail(w, `${s.label} step ${i}: unknown panel ${k}`); });
      });
    }
  }
}

const scene = (w, s) => {
  const ids = s.nodes.map((n) => n.id);
  const known = [...ids, ...(s.zones || []).map((z, k) => z.id || `z${k}`)];
  unique(w, ids);
  s.nodes.forEach((n) => { if (n.x < 64 || n.x > 726 || n.y < 39 || n.y > 333) fail(w, `${n.id} outside the frame (${n.x},${n.y})`); });
  s.nodes.forEach((a, i) => s.nodes.slice(i + 1).forEach((b) => {
    if (Math.abs(a.x - b.x) < 128 && Math.abs(a.y - b.y) < 78 && !a.hidden && !b.hidden) fail(w, `${a.id} overlaps ${b.id}`);
  }));
  s.steps.forEach((st, i) => {
    if (!st.say) fail(w, `step ${i} says nothing`);
    (st.go || []).forEach(([a, b]) => [a, b].forEach((x) => { if (!ids.includes(x)) fail(w, `step ${i}: unknown box ${x}`); }));
    [...(st.show || []), ...(st.hide || []), ...Object.keys(st.set || {})].forEach((x) => { if (!known.includes(x)) fail(w, `step ${i}: unknown ${x}`); });
  });
};
unique('aws', TOPICS.map((t) => t.id));
scene('aws/map', BIG_PICTURE);
known('aws', PARTS_MORE, TOPICS.map((t) => t.id));
known('aws', ANSWERS_MORE, TOPICS.map((t) => t.id));
for (const t of TOPICS) {
  const w = `aws/${t.id}`;
  need(w, t, ['icon', 'name', 'full', 'tagline', 'why', 'analogy', 'parts', 'use', 'watch', 'docs', 'idea', 'code', 'interview']);
  if (!AWS_CATS.some((c) => c.id === t.cat)) fail(w, `unknown category ${t.cat}`);
  quiz(w, t.quiz);
  lined(w, PARTS_MORE[t.id], t.parts);
  lined(w, ANSWERS_MORE[t.id], t.interview);
  deepEnough(w, t.parts, MIN.part, 'd');
  deepEnough(w, t.interview, MIN.answer, 'a');
  scene(`${w} (1)`, t.without);
  scene(`${w} (2)`, t.with);
}

/* Playbook, Core CS and Frontend: follow-up answers and vocabulary follow the same minimum. */
const CS = DEFS.cs.lessons;
const FE = DEFS.frontend.lessons;
for (const [ep, list, more] of [['playbook', LESSONS, DEEPER], ['cs', CS, DEEPER_CS], ['frontend', FE, DEEPER_FRONTEND]]) {
  known(ep, more, list.map((l) => l.id));
  for (const l of list) {
    const w = `${ep}/${l.id}`;
    const terms = l.terms.map((t) => (Array.isArray(t) ? { d: t[1], more: t[2] } : t));
    if (l.followups.length < 2) fail(w, 'needs at least 2 interview questions');
    if (more[l.id]) { lined(w, more[l.id].q, l.followups); lined(w, more[l.id].t, terms); }   // otherwise the longer text is inline
    deepEnough(w, l.followups, MIN.answer, 'hint');
    deepEnough(w, terms, MIN.part, 'd');
  }
}

console.log(`${TRACKS.reduce((n, t) => n + t.lessons.length, 0)} lessons and ${TOPICS.length} AWS topics, ${LESSONS.length} Playbook, ${CS.length} Core CS and ${FE.length} Frontend lessons checked, ${bad.length} problems`);
bad.forEach((b) => console.log('  ' + b));
process.exit(bad.length ? 1 : 0);
