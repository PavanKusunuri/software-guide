/* Checks the shape of every Dev Fundamentals lesson and AWS topic: `node scripts/validate-topics.mjs`.
   Catches what the build cannot: a step that highlights a missing line, sets an unknown panel, or moves a packet to an unknown box. */
import { TRACKS } from '../src/learn/tracks.js';
import { TOPICS, AWS_CATS, BIG_PICTURE } from '../src/aws/content/index.js';

const bad = [];
const fail = (where, msg) => bad.push(`${where}: ${msg}`);
const need = (where, o, fields) => fields.forEach((f) => { if (o[f] === undefined || o[f] === '' || (Array.isArray(o[f]) && !o[f].length)) fail(where, `missing ${f}`); });
const quiz = (where, q) => { if (!q?.q || !q.options || q.options.length < 3 || !(q.answer in q.options) || !q.why) fail(where, 'bad quiz'); };
const unique = (where, ids) => ids.forEach((id, i) => { if (ids.indexOf(id) !== i) fail(where, `duplicate id ${id}`); });

for (const t of TRACKS) {
  unique(t.name, t.lessons.map((l) => l.id));
  for (const l of t.lessons) {
    const w = `${t.id || t.name}/${l.id}`;
    need(w, l, ['cat', 'icon', 'title', 'tagline', 'covers', 'definition', 'realWorld', 'problem', 'sim', 'idea', 'remember', 'pitfalls', 'code', 'interview', 'quiz']);
    quiz(w, l.quiz);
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
for (const t of TOPICS) {
  const w = `aws/${t.id}`;
  need(w, t, ['icon', 'name', 'full', 'tagline', 'why', 'analogy', 'parts', 'use', 'watch', 'docs', 'idea', 'code', 'interview']);
  if (!AWS_CATS.some((c) => c.id === t.cat)) fail(w, `unknown category ${t.cat}`);
  quiz(w, t.quiz);
  scene(`${w} (1)`, t.without);
  scene(`${w} (2)`, t.with);
}

console.log(`${TRACKS.reduce((n, t) => n + t.lessons.length, 0)} lessons and ${TOPICS.length} AWS topics checked, ${bad.length} problems`);
bad.forEach((b) => console.log('  ' + b));
process.exit(bad.length ? 1 : 0);
