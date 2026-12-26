/* Checks the guide without a browser: complete content, working links, examples that run,
   and simulators that really show what the lessons say.   npm run check */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as M from '../src/playbook/demos/models.js';
import { LESSONS, CATS } from '../src/playbook/content/index.js';
import { QUESTIONS, QCATS, show } from '../src/interview/questions/index.js';
import { GUIDES, GCATS } from '../src/interview/guides.js';
import { OOD, runOod } from '../src/interview/ood.js';
import { STEPS, ROADMAPS, CARDS } from '../src/interview/method.js';
import { PAPERS } from '../src/library/papers.js';
import { ARTICLES } from '../src/library/articles.js';
import { BLOGS, BOOKS, SOURCES } from '../src/library/lists.js';
import { resolve } from '../src/refs.js';

let n = 0; const bad = [];
const ok = (cond, msg) => { n += 1; if (!cond) bad.push(msg); };
const between = (v, a, b, msg) => ok(v >= a && v <= b, `${msg}: ${v} is not between ${a} and ${b}`);
const unique = (a, msg) => ok(new Set(a).size === a.length, `${msg}: repeated ${a.filter((x, i) => a.indexOf(x) !== i)}`);
const filled = (x, path) => { if (typeof x === 'string') ok(x.trim().length > 0 && !/\bundefined\b|TODO|FIXME/.test(x.replace(/`[^`]*`/g, '')), `${path}: empty or unfinished`); else if (Array.isArray(x)) { ok(x.length > 0, `${path}: empty list`); x.forEach((y, i) => filled(y, `${path}[${i}]`)); } else if (x && typeof x === 'object') Object.entries(x).forEach(([k, v]) => k !== 'src' && k !== 'code' && filled(v, `${path}.${k}`)); else ok(x !== undefined && x !== null && !Number.isNaN(x), `${path}: missing`); };
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

/* ---- lessons ---- */
unique(LESSONS.map((l) => l.id), 'Lesson ids');
LESSONS.forEach((l, i) => ok(l.n === i + 1, `Lesson ${l.id}: number ${l.n}, expected ${i + 1}`));
const demos = read('src/playbook/demos/index.js');
for (const l of LESSONS) {
  filled(l, `lesson ${l.id}`);
  for (const k of ['icon', 'title', 'tagline', 'problem', 'idea', 'steps', 'tryIt', 'terms', 'use', 'watch', 'code', 'real', 'quiz']) ok(l[k], `Lesson ${l.id}: no ${k}`);
  ok(CATS[l.cat], `Lesson ${l.id}: unknown category ${l.cat}`);
  ok(l.quiz.options.length === 4 && l.quiz.options[l.quiz.answer] && new Set(l.quiz.options).size === 4, `Lesson ${l.id}: quiz options`);
  ok(new RegExp(`(^|\\s)'?${l.id}'?:`, 'm').test(demos), `Lesson ${l.id}: no simulator`);
  for (const m of JSON.stringify(l).matchAll(/lesson (\d+)/g)) ok(LESSONS[m[1] - 1], `Lesson ${l.id}: refers to lesson ${m[1]}`);
}

/* ---- interview and library ---- */
for (const [name, list] of Object.entries({ QUESTIONS, GUIDES, OOD, PAPERS })) unique(list.map((x) => x.id), name);
const link = (ref, from) => ok(resolve(ref), `${from}: broken link ${ref}`);
for (const q of QUESTIONS) { filled(q, `question ${q.id}`); ok(QCATS[q.cat], `Question ${q.id}: category`); between(q.level, 1, 3, `Question ${q.id}: level`); q.links.forEach((r) => link(r, `question ${q.id}`)); q.math.forEach((m) => ok(Number.isFinite(m.value) && m.value > 0 && !/NaN|undefined/.test(show(m.value, m.unit)), `Question ${q.id}: number ${m.label}`)); q.flow.forEach((x) => ok(x.steps.length > 1, `Question ${q.id}: flow ${x.name}`)); }
for (const g of GUIDES) { filled(g, `guide ${g.id}`); ok(GCATS[g.cat], `Guide ${g.id}: category`); g.rows.forEach((r) => ok(r.length === g.opts.length + 1, `Guide ${g.id}: row “${r[0]}” has ${r.length - 1} cells for ${g.opts.length} columns`)); g.links.forEach((r) => link(r, `guide ${g.id}`)); }
for (const o of OOD) { let r; try { r = runOod(o); } catch (err) { r = err.message; } ok(r === true, `Object design ${o.id}: the printed code fails its test (${r})`); o.links.forEach((x) => link(x, `ood ${o.id}`)); }
for (const x of PAPERS) { filled(x, `paper ${x.id}`); x.links.forEach((r) => link(r, `paper ${x.id}`)); }
ROADMAPS.forEach((r) => r.weeks.forEach(([t, refs]) => refs.forEach((x) => link(x, `plan ${r.id}, ${t}`))));
unique(CARDS.map((c) => c[1]), 'Flashcards'); CARDS.forEach((c) => { filled(c, 'card'); link(c[3], `card “${c[1]}”`); });
ok(STEPS.reduce((a, s) => a + s.min, 0) === 45, 'The interview steps do not add up to 45 minutes');
ARTICLES.forEach((a) => a.links.forEach((r) => link(r, `articles ${a.topic}`)));
const urls = [...ARTICLES.flatMap((a) => a.items.map((i) => i[2])), ...BLOGS.flatMap((g) => g.items.map((i) => i[1])), ...BOOKS.flatMap((g) => g.items.map((i) => i[2])), ...SOURCES.map((s) => s[2]), ...PAPERS.map((x) => x.read)];
urls.forEach((u) => { let good = false; try { good = /^https?:$/.test(new URL(u).protocol); } catch { /* not a link */ } ok(good, `Bad address ${u}`); });
unique(ARTICLES.flatMap((a) => a.items.map((i) => i[2])), 'Article links');
const app = read('src/App.jsx');
ok(app.includes(`'${LESSONS.length} lessons`), `Menu: number of lessons is not ${LESSONS.length}`);
ok(app.includes(`'${QUESTIONS.length} design questions`), `Menu: number of questions is not ${QUESTIONS.length}`);
ok(app.includes(`'${PAPERS.length} landmark systems`), `Menu: number of papers is not ${PAPERS.length}`);

/* ---- styles: a section may only use classes from style files it imports, because sections load separately ---- */
const walk = (dir) => readdirSync(new URL(`../${dir}`, import.meta.url)).flatMap((f) => (statSync(new URL(`../${dir}/${f}`, import.meta.url)).isDirectory() ? walk(`${dir}/${f}`) : [`${dir}/${f}`]));
const files = walk('src'); const src = Object.fromEntries(files.filter((f) => /\.(jsx?|css)$/.test(f)).map((f) => [f, read(f)]));
const classesIn = (css) => new Set([...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/\.(-?[a-zA-Z_][\w-]*)/g)].map((m) => m[1]));
const defined = Object.fromEntries(Object.keys(src).filter((f) => f.endsWith('.css')).map((f) => [f, classesIn(src[f])]));
const reach = (f, seen = new Set()) => { if (seen.has(f) || !src[f]) return seen; seen.add(f); for (const m of src[f].matchAll(/(?:from|import)\s*\(?\s*'(\.[^']+)'/g)) reach(join(f, '..', m[1]), seen); return seen; };
for (const [, id, path] of app.matchAll(/(\w+): lazy\(\(\) => import\('\.\/([^']+)'\)\)/g)) {
  const all = [...reach(`src/${path}`)]; const have = new Set([...defined['src/styles.css']]); all.filter((f) => f.endsWith('.css')).forEach((f) => defined[f].forEach((c) => have.add(c)));
  const used = new Set(all.filter((f) => f.endsWith('.jsx')).flatMap((f) => [...src[f].matchAll(/className=(?:"([^"]+)"|\{`([^`]+)`\})/g)].flatMap((m) => (m[1] || m[2]).replace(/\$\{[^}]*\}/g, ' ').split(/\s+/))).filter(Boolean));
  for (const c of used) if (!have.has(c) && c !== 'playground') /* .playground: small adjustments inside single case studies */ { const other = Object.keys(defined).filter((f) => defined[f].has(c)); ok(!other.length, `Section ${id}: class .${c} is only styled in ${other}, which this section does not load`); }
}

/* ---- the simulators show what the lessons claim ---- */
between(M.slowPages(1, 100, false), 0.62, 0.65, 'latency: 100 calls with 1% slow ones');
between(M.slowPages(1, 100, true), 0, 0.012, 'latency: with a second request');
between(M.parallel(0.999, 1) ** 4, 0.9959, 0.9961, 'availability: four parts in a row');
between(M.budget(99.9, 2).lastsDays, 1.4, 1.6, 'slo: the budget lasts 1.5 days');
{ const t = (proto, loss) => { let s = 0; for (let i = 1; i <= 60; i += 1) s += Math.max(...M.pageLoad({ proto, files: 24, rtt: 80, loss, seed: i })); return s / 60; }; ok(t('h2', 0) < t('h1', 0) && t('h3', 0) < t('h2', 0), 'http: each version is quicker without loss'); ok(t('h3', 5) < t('h2', 5), 'http: HTTP/3 suffers less from loss'); }
{ const h = (w) => ['lru', 'lfu'].map((x) => M.hitRate(x, M.workload(w))); const scan = h('scan'); const trend = h('trend'); ok(scan[1] > scan[0], 'cache: LFU wins with a scan'); ok(trend[0] > trend[1], 'cache: LRU wins with a trend'); }
{ const S = ['A', 'B', 'C', 'D']; const mod = M.moved((k) => M.hash32(k) % 4, (k) => M.hash32(k) % 5); const a = M.ring(S, 100); const b = M.ring([...S, 'E'], 100); const r = M.moved((k) => M.ringOwner(a, k), (k) => M.ringOwner(b, k)); between(mod, 0.75, 0.85, 'ring: hash % n moves most keys'); between(r, 0.1, 0.27, 'ring: consistent hashing moves few'); }
{ const pts = M.geoPoints(); let miss = 0; let missNb = 0; for (let i = 0; i < 100; i += 1) { const u = [(i * 37) % 100, (i * 61) % 100]; const t = M.near(pts, u, 8).length; miss += t - M.geoSearch(pts, u, 8, false).found.length; missNb += t - M.geoSearch(pts, u, 8, true).found.length; } ok(miss > 0 && missNb === 0, 'geo: only the neighbouring boxes find everything'); }
{ const evs = M.lateEvents(30); const wrong = (o) => M.windows(evs, o).filter((x) => x.n !== x.truth).length; ok(wrong({ by: 'event', wait: 120 }) === 0, 'streams: waiting two minutes is exact'); ok(wrong({ by: 'proc', wait: 0 }) > 0, 'streams: arrival time is wrong'); }
{ const sum = (l) => M.overload({ rate: 1300, cap: 1000, limit: l }).reduce((a, x) => a + x.good, 0) / 60; ok(sum(1000) > 950 && sum(0) < 600, 'overload: a limited queue keeps the useful work'); ok(M.overload({ rate: 1300, cap: 1000, limit: 0 }).at(-1).good === 0, 'overload: without a limit nothing useful remains'); }
{ const songs = M.songPlays(); const h = M.hllNew(10); songs.forEach((x) => M.hllAdd(h, x)); const real = new Set(songs).size; ok(Math.abs(M.hllCount(h) / real - 1) < 0.1, 'sketches: HyperLogLog within 10%'); }
{ const f = (s, t) => M.featureDays(s, t).total; ok(f('mono', 1) < f('micro', 1) && f('mono', 12) > f('micro', 12) && f('distributed', 12) > f('mono', 12), 'monolith: one team versus twelve'); const w = M.featureDays('mono', 12); ok(w.wait > w.work, 'monolith: waiting dominates with 12 teams'); }
{ const a = M.placePods(6, 0.5, [true, true, true]); const b = M.placePods(6, 0.5, [true, false, true]); ok(!a.pending && !b.pending && !b.nodes[1].pods.length, 'containers: pods move to other machines'); ok(M.placePods(30, 2, [true, true, true]).pending === 24, 'containers: no room'); }
{ const c = (l) => M.feedCost({ mode: 'hybrid', limit: 10 ** l }).total; const all = [2, 3, 4, 5, 6, 7, 8].map(c); const best = Math.min(...all); ok(best < M.feedCost({ mode: 'pull' }).total && best < M.feedCost({ mode: 'push' }).total && ![0, 6].includes(all.indexOf(best)), 'feeds: a hybrid in the middle is cheapest'); }
{ const p = M.vecPoints(); const g = M.vecGraph(p); const R = M.rng(7); const res = (w) => { let r = 0; let c = 0; for (let i = 0; i < 60; i += 1) { const q = [R() * 100, R() * 100]; const e = M.vecExact(p, q, 5); const s = M.vecSearch(p, g, q, 5, w); r += s.found.filter((x) => e.includes(x)).length / 5; c += s.compared; } return [r / 60, c / 60]; }; const [r5, c5] = res(5); const [r20, c20] = res(20); ok(r5 < 0.95 && r20 > 0.97 && c5 < c20 && c20 < 150, `vectors: wider is better and dearer (${r5}, ${r20}, ${c5}, ${c20})`); }
{ const t = M.retrieve('Can I return headphones?', 'tiny').map((c) => c.text).join(); const g = M.retrieve('Can I return headphones?', 'good').map((c) => c.text).join(); ok(t.includes('30 days') && !t.includes('seal') && g.includes('seal'), 'rag: tiny chunks lose the condition'); }
{ const s = (mode) => M.llmRun({ mode, slots: 6 }).steps; ok(s('one') > s('static') && s('static') > s('continuous'), 'llm: continuous batching is quickest'); ok(M.kvFit({ answer: 12000 }) < 8 && M.kvFit({ answer: 500 }) >= 8, 'llm: long answers use up the memory'); }
{ ok(M.funnel(400) >= 0.9, 'recommender: 400 candidates keep the best'); const e = (x) => M.explore({ rounds: 300, eps: x }); ok(e(0).shown.filter(Boolean).length === 1 && e(0.1).rate > e(0).rate + 0.1, 'recommender: exploring pays'); }

if (bad.length) { console.error(`${bad.length} problems:\n- ${bad.join('\n- ')}`); process.exit(1); }
console.log(`All ${n} checks passed: ${LESSONS.length} lessons, ${QUESTIONS.length} questions, ${GUIDES.length} guides, ${OOD.length} object designs, ${CARDS.length} flashcards, ${PAPERS.length} landmark systems, ${urls.length} external links.`);
