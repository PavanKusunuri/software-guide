/* Build time only: reads every lesson and works out the search index, counts and titles.
   The browser never loads this file. scripts/site-data-plugin.mjs runs it and serves the results as
   the `virtual:site-…` modules listed there. */
import { LESSONS, CATS } from '../playbook/content/index.js';
import { PATTERNS, PCATS } from '../patterns/index.js';
import { SEC_LESSONS, SEC_CATS } from '../security/content.js';
import { FS_LESSONS, FS_CATS } from '../fullstack/content.js';
import { DEV_LESSONS, DEV_CATS, DEV_EP, DEV_ORDER, lessonsOf } from '../devstack/content.js';
import { TOPICS as NODE_TOPICS, GROUPS as NODE_GROUPS } from '../node/content.js';
import { TOPICS as AWS_TOPICS, AWS_CATS } from '../aws/content/index.js';
import { ARCHS } from '../arch/content.js';
import { SYSTEMS } from '../systems/content.js';
import { CORE as JS_CORE, ES as JS_ES } from '../js/content/index.js';
import { LESSONS as JSP_LESSONS, JCATS as JSP_CATS } from '../jsprep/content/index.js';
import { PROBLEMS } from '../problems/content.js';
import { LIBRARY } from '../library/content.js';
import { PROBLEMS as LLD, METHOD as LLD_METHOD } from '../lld/content.js';
import { DEFS as LDEFS } from '../lessons/defs.js';
import { SQL_LESSONS, SQL_CATS } from '../sqlcourse/content.js';
import { ARRAY_METHODS, STRING_METHODS } from '../jsmethods/methods.js';
import { IV_LESSONS, IV_CATS } from '../interviewqa/content.js';
import { QUESTIONS as RT_QUESTIONS, ICATS as RT_CATS } from '../realtime/content/index.js';
import { FE_QUESTIONS, FE_CATS } from '../feqa/content/index.js';
import { RD_LESSONS, RD_CATS } from '../reactdive/content.js';
import { RB_LESSONS, RB_CATS } from '../reactbuild/content.js';
import { JL_LESSONS, JL_CATS } from '../jslab/content.js';
import { NL_LESSONS, NL_CATS } from '../nodelab/content.js';
import { TRACKS } from '../learn/tracks.js';
import { LESSONS as SQL_LAB } from '../sql/lessons.js';
import { SECTIONS, CASE_IDS } from './routes.js';
import { PATHS } from '../components/paths.js';
import { BASICS } from '../basics/index.js';

export { TRACK_INFO } from '../learn/tracks.js';

const kw = (...parts) => parts.flat().filter(Boolean).join(' ').toLowerCase();
const nice = (id) => id.replace(/-/g, ' ');
const secCat = (id) => (Array.isArray(SEC_CATS) ? SEC_CATS.find((c) => c.id === id) : SEC_CATS[id]);

const items = [];
const add = (ep, item, title, sub, icon, keywords, badge) => items.push({ key: `${ep}:${item || ''}`, ep, item, title, sub: sub || '', icon, keywords: kw(title, keywords), badge });

BASICS.forEach((l) => add('basics', l.id, l.title, l.q, l.icon, [nice(l.id), l.short, 'computer science basics beginner'], `Start Here · ${String(l.n).padStart(2, '0')}`));
LESSONS.forEach((l) => add('playbook', l.id, l.title, l.tagline, l.icon, [nice(l.id), CATS[l.cat]?.label, l.terms?.map((t) => t.t)], `Playbook · ${String(l.n).padStart(2, '0')}`));
PATTERNS.forEach((p) => add('patterns', p.id, p.title, p.tagline, p.icon, [nice(p.id), PCATS[p.cat]?.label, p.smell], 'Design pattern'));
SEC_LESSONS.forEach((l) => add('security', l.id, l.title, l.tagline, l.icon, [nice(l.id), secCat(l.cat)?.label], `Security · ${String(l.n).padStart(2, '0')}`));
FS_LESSONS.forEach((l) => add('fullstack', l.id, l.title, l.tagline, l.icon, [nice(l.id), FS_CATS.find((c) => c.id === l.cat)?.label, l.terms.map((t) => t.t), 'full stack'], `Full-Stack · ${String(l.n).padStart(2, '0')}`));
SQL_LESSONS.forEach((l) => add('sqlcourse', l.id, l.title, l.tagline, l.icon, [nice(l.id), SQL_CATS[l.cat]?.label], `SQL course · ${String(l.n).padStart(2, '0')}`));
IV_LESSONS.forEach((l) => add('qa', l.id, l.title, l.tagline, l.icon, [l.id.replace(/-/g, ' '), IV_CATS[l.cat]?.label, l.question], `Interview Q&A · ${String(l.n).padStart(2, '0')}`));
RT_QUESTIONS.forEach((x) => add('realtime', x.id, x.short, x.q, x.icon, [nice(x.id), RT_CATS[x.cat].label, 'real time situational senior interview'], `Real-time · ${String(x.n).padStart(2, '0')}`));
FE_QUESTIONS.forEach((x) => add('feqa', x.id, x.title, x.question, x.icon, [nice(x.id), FE_CATS[x.cat].label, x.terms.map((t) => t.t), 'frontend scenario interview'], `Frontend scenario · ${String(x.n).padStart(2, '0')}`));
RD_LESSONS.forEach((l) => add('react', l.id, l.title, l.tagline, l.icon, [l.id.replace(/-/g, ' '), RD_CATS[l.cat]?.label, l.question, 'react hooks'], `React Deep Dive · ${String(l.n).padStart(2, '0')}`));
RB_LESSONS.forEach((l) => add('reactbuild', l.id, l.title, l.tagline, l.icon, [l.id.replace(/-/g, ' '), RB_CATS[l.cat]?.label, l.question, 'react machine coding ui component'], `React Machine Coding · ${String(l.n).padStart(2, '0')}`));
JL_LESSONS.forEach((l) => add('jslab', l.id, l.title, l.tagline, l.icon, [l.id.replace(/-/g, ' '), JL_CATS[l.cat]?.label, l.question], `JavaScript Labs · ${String(l.n).padStart(2, '0')}`));
NL_LESSONS.forEach((l) => add('nodelab', l.id, l.title, l.tagline, l.icon, [l.id.replace(/-/g, ' '), NL_CATS[l.cat]?.label, l.question], `Node.js Labs · ${String(l.n).padStart(2, '0')}`));
DEV_LESSONS.forEach((l) => add(DEV_EP[l.cat], l.id, l.title, l.tagline, l.icon, [nice(l.id), DEV_CATS[l.cat]?.label], `${DEV_CATS[l.cat].label} · ${String(lessonsOf(l.cat).findIndex((x) => x.id === l.id) + 1).padStart(2, '0')}`));
TRACKS.forEach((t) => t.lessons.forEach((l) => add(t.ep, l.id, l.title, l.tagline, l.icon, [nice(l.id), l.covers, t.name], `${t.name} · ${String(l.n).padStart(2, '0')}`)));
NODE_TOPICS.forEach((t) => add('node', t.id, t.name, t.tagline, t.icon, [t.short, NODE_GROUPS.find((g) => g.id === t.group)?.name], 'Node.js'));
AWS_TOPICS.forEach((t) => add('aws', t.id, t.name, t.tagline, t.icon, [t.full, nice(t.id), AWS_CATS.find((c) => c.id === t.cat)?.label], 'AWS'));
JS_CORE.forEach((t) => add('js', t.id, t.title, t.tagline, t.icon, [nice(t.id), t.terms?.map((x) => x.t)], `JavaScript · ${String(t.n).padStart(2, '0')}`));
JS_ES.forEach((t) => add('jses', t.id, t.title, t.tagline, t.icon, [nice(t.id), t.edition, (t.features || []).map((f) => f.n)], `ES versions · ${String(t.n).padStart(2, '0')}`));
JSP_LESSONS.forEach((t) => add('jsprep', t.id, t.title, t.tagline, t.icon, [nice(t.id), JSP_CATS[t.cat]?.label, t.ask], `JS interviews · ${String(t.n).padStart(2, '0')}`));
ARRAY_METHODS.forEach((m) => add('jsmethods', `array-${m.id}`, `Array ${m.name}`, m.what, '🧺', [m.sig, m.tag], 'JS array method'));
STRING_METHODS.forEach((m) => add('jsmethods', `string-${m.id}`, `String ${m.name}`, m.what, '🔤', [m.sig, m.tag], 'JS string method'));
[['jsall', 'array', 'Array methods (complete)', '🧺', 'push pop map filter reduce splice slice flat sort at findLast toSorted'], ['jsall', 'string', 'String methods (complete)', '🔤', 'split slice replaceAll padStart trim includes match at'], ['jsall', 'object', 'Object methods (complete)', '🧱', 'keys values entries assign freeze fromEntries groupBy structuredClone'],
  ['pymethods', 'list', 'Python list methods', '📋', 'append extend insert pop remove sort reverse copy'], ['pymethods', 'str', 'Python str methods', '🔤', 'split join strip replace format find upper lower f-string'], ['pymethods', 'dict', 'Python dict methods', '📖', 'get items keys values update pop setdefault'], ['pymethods', 'tuple', 'Python tuple methods', '📦', 'count index unpack namedtuple'], ['pymethods', 'set', 'Python set methods', '🎯', 'add union intersection difference discard']]
  .forEach(([ep, item, title, icon, words]) => add(ep, item, title, `${title}: ${words.split(' ').slice(0, 5).join(', ')} and the rest, each animated, with examples you can edit and run.`, icon, [words, 'python javascript methods'], SECTIONS[ep].short));
['pytypes', 'oop'].forEach((id) => add(id, null, SECTIONS[id].name, SECTIONS[id].blurb, SECTIONS[id].icon, [id === 'oop' ? 'classes inheritance polymorphism encapsulation abstraction mixins prototypes dunder magic methods' : 'int float str list tuple dict set bool None mutable immutable truthiness'], id === 'oop' ? 'OOP' : 'Python types'));
ARCHS.forEach((a) => add('arch', a.id, a.name, a.tagline, a.icon, [a.short, nice(a.id)], 'Architecture'));
SYSTEMS.forEach((s) => add('systems', s.id, `${s.name}: ${s.topic}`, s.tagline, s.icon, [s.short, s.name, s.topic, nice(s.id)], 'System design'));
Object.values(LDEFS).forEach((d) => d.lessons.forEach((l, i) => add(d.id, l.id, l.title, l.tagline, l.icon, [l.intro, l.terms?.map((t) => t[0])], `${SECTIONS[d.id].short} · ${String(i + 1).padStart(2, '0')}`)));
LLD_METHOD.forEach((l) => add('lld', l.id, l.title, l.tagline, l.icon, [l.intro, l.cat], 'Machine coding · Method'));
LLD.forEach((p) => add('lld', p.id, p.title, p.tagline, p.icon, [p.prompt, p.cat], `Machine coding · ${String(p.n).padStart(2, '0')}`));
PROBLEMS.forEach((p) => add('problems', p.id, p.title, p.tagline, p.icon, [p.prompt, p.cat], `Design problem · ${String(p.n).padStart(2, '0')}`));
LIBRARY.forEach((x) => add('library', x.id, x.title, x.tagline, x.icon, [x.by, x.year, x.year ? 'paper history' : 'reading list links'], 'Library'));
[['ready', 'Readiness score', 'Your readiness for each section, from the lessons you completed and your drill accuracy.'],
  ['drill', 'Question drill', 'Multiple-choice questions drawn from the lessons; each answer updates your readiness score.'],
  ['cards', 'Flashcards (spaced repetition)', 'Flashcards from lesson vocabulary and interview questions, repeated on a schedule.'],
  ['explain', 'Explain it', 'Explain a concept in your own words, then compare it with a model answer and score yourself.'],
  ['flaw', 'Spot the flaw', 'Read a short design, find what is wrong with it and check your reasoning.'],
  ['mock', 'Timed mock interview', 'A design problem, a countdown and a rubric: run a system-design mock interview on your own.'],
  ['canvas', 'Architecture canvas', 'Pick the building blocks for a design problem and check them against a reference design.'],
].forEach(([t, title, about]) => add('practice', t, title, about, '🏋️', ['practice', 'quiz', 'mock', 'flashcards'], 'Practice'));
add('labs', null, SECTIONS.labs.name, SECTIONS.labs.blurb, SECTIONS.labs.icon, ['simulators simulations hands-on break failure playground'], 'Labs');
add('casestudies', null, SECTIONS.casestudies.name, SECTIONS.casestudies.blurb, SECTIONS.casestudies.icon, ['case studies overview comparison table'], 'Case study');
['cheatsheet', 'progress', 'about'].forEach((id) => add(id, null, SECTIONS[id].name, SECTIONS[id].blurb, SECTIONS[id].icon, ['print pdf revision sync export backup import'], 'Site'));
CASE_IDS.forEach((id) => add(id, null, SECTIONS[id].name, SECTIONS[id].blurb, SECTIONS[id].icon, ['case study'], 'Case study'));

export const INDEX = items;
const byKey = Object.fromEntries(items.map((i) => [i.key, i]));

export const COUNTS = {
  basics: BASICS.length,
  playbook: LESSONS.length,
  arch: ARCHS.length,
  systems: SYSTEMS.length,
  problems: PROBLEMS.length,
  library: LIBRARY.length,
  lld: LLD.length,
  ...Object.fromEntries(Object.values(LDEFS).map((d) => [d.id, d.lessons.length])),
  patterns: PATTERNS.length,
  node: NODE_TOPICS.length,
  js: JS_CORE.length,
  jses: JS_ES.length,
  jsprep: JSP_LESSONS.length,
  aws: AWS_TOPICS.length,
  sqlcourse: SQL_LESSONS.length,
  security: SEC_LESSONS.length,
  fullstack: FS_LESSONS.length,
  qa: IV_LESSONS.length,
  realtime: RT_QUESTIONS.length,
  feqa: FE_QUESTIONS.length,
  react: RD_LESSONS.length,
  reactbuild: RB_LESSONS.length,
  jslab: JL_LESSONS.length,
  nodelab: NL_LESSONS.length,
  devstack: DEV_LESSONS.length,
  ...Object.fromEntries(DEV_ORDER.map((c) => [DEV_EP[c], lessonsOf(c).length])),
  ...Object.fromEntries(TRACKS.map((t) => [t.ep, t.lessons.length])),
  cases: CASE_IDS.length,
};
COUNTS.total = Object.values(COUNTS).reduce((a, b) => a + b, 0);

/* Section-level counts shown in menus ("98 lessons"). */
export const COUNT_LABEL = {
  basics: `${COUNTS.basics} lessons`,
  interview: '3 tools',
  playbook: `${COUNTS.playbook} lessons`,
  arch: `${COUNTS.arch} styles`,
  systems: `${COUNTS.systems} systems`,
  problems: `${COUNTS.problems} problems`,
  library: `${COUNTS.library} pages`,
  lld: `${COUNTS.lld} coding problems`,
  behavioral: `${COUNTS.behavioral} lessons`,
  cs: `${COUNTS.cs} lessons`,
  frontend: `${COUNTS.frontend} lessons`,
  career: `${COUNTS.career} lessons`,
  foundations: `${COUNTS.foundations} lessons`,
  patterns: `${COUNTS.patterns} patterns`,
  node: `${COUNTS.node} lessons`,
  js: `${COUNTS.js} lessons`,
  jses: `${COUNTS.jses} editions`,
  jsprep: `${COUNTS.jsprep} lessons`,
  jsmethods: `${ARRAY_METHODS.length + STRING_METHODS.length} methods`,
  jsall: '118 methods',
  pymethods: '149 methods',
  pytypes: '22 topics',
  oop: '18 topics',
  aws: `${COUNTS.aws} topics`,
  sqlcourse: `${COUNTS.sqlcourse} lessons`,
  security: `${COUNTS.security} lessons`,
  fullstack: `${COUNTS.fullstack} lessons`,
  qa: `${COUNTS.qa} questions`,
  realtime: `${COUNTS.realtime} questions`,
  feqa: `${COUNTS.feqa} questions`,
  react: `${COUNTS.react} lessons`,
  reactbuild: `${COUNTS.reactbuild} builds`,
  jslab: `${COUNTS.jslab} labs`,
  nodelab: `${COUNTS.nodelab} labs`,
  devstack: `${DEV_ORDER.length} topics`,
  ...Object.fromEntries(TRACKS.map((t) => [t.ep, `${t.lessons.length} lessons`])),
  ...Object.fromEntries(DEV_ORDER.map((c) => [DEV_EP[c], `${lessonsOf(c).length} lessons`])),
};

/* What the home page needs: the steps of the guided paths, and playbook titles for "Continue". */
export const HOME_STEPS = Object.fromEntries(PATHS.flatMap((p) => p.steps).map((k) => {
  if (!byKey[k]) throw new Error(`Guided path step "${k}" does not exist`);
  const { key, ep, item, title } = byKey[k];
  return [k, { key, ep, item, title }];
}));
export const PLAYBOOK = LESSONS.map(({ id, title }) => ({ id, title }));

/* A section's own page (/aws) opens its first lesson, so that lesson's address (/aws/cloud-fundamentals) shows the
   same content. It is flagged here so pageMeta() can name the section page as the canonical one. */
const firstItem = {};
INDEX.forEach((i) => { if (i.item) firstItem[i.ep] ||= i.key; });

/* Browser-tab titles and descriptions for lesson pages: [title, subtitle, 1 if it repeats the section page]. */
export const META = Object.fromEntries(INDEX.filter((i) => i.item).map((i) => [i.key, [i.title, i.sub || '', ...(firstItem[i.ep] === i.key ? [1] : [])]]));

/* Titles for the study plan. */
const titles = (list, name = (x) => x.title) => Object.fromEntries(list.map((x) => [x.id, name(x)]));
export const TITLES = {
  playbook: titles(LESSONS),
  patterns: titles(PATTERNS),
  aws: titles(AWS_TOPICS, (t) => t.title || t.name),
  security: titles(SEC_LESSONS),
  arch: titles(ARCHS, (a) => a.title || a.name),
  systems: titles(SYSTEMS, (s) => `${s.name}: ${s.topic}`),
  jsprep: titles(JSP_LESSONS),
  sql: titles(SQL_LAB),
  problems: titles(PROBLEMS),
  lld: titles([...LLD_METHOD, ...LLD]),
  sqlcourse: titles(SQL_LESSONS),
  ...Object.fromEntries(Object.values(LDEFS).map((d) => [d.id, titles(d.lessons)])),
};

/* Which design problems lean on each Playbook lesson, so a lesson can link back to them: lesson id -> [[id, title]]. */
export const RELATED = {};
PROBLEMS.forEach((p) => (p.related || []).forEach(([ep, item]) => { if (ep === 'playbook') (RELATED[item] ||= []).push([p.id, p.title]); }));
