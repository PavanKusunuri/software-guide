/* Single source of truth for sections, menu groups and URL handling. */
import { TRACK_INFO as TRACKS } from 'virtual:tracks';

export const SECTIONS = {
  labs: { id: 'labs', icon: '🧪', name: 'Engineering Labs', short: 'Labs', blurb: 'Interactive engineering simulators: scale a system, break a service, retry a payment and see why it fails.' },
  basics: { id: 'basics', icon: '🌱', name: 'Start Here: CS Basics', short: 'Start Here', param: 't', blurb: 'For people who build software but never studied computer science: short lessons on the ideas every other page assumes, each with an everyday picture and a quick check.' },
  cheatsheet: { id: 'cheatsheet', icon: '🖨️', name: 'Cheat Sheets', short: 'Cheat sheets', blurb: 'Printable revision sheets: every key term and likely interview question, by section.' },
  progress: { id: 'progress', icon: '🔄', name: 'Progress & Sync', short: 'Progress', blurb: 'Export, import and clear your saved progress. No account needed.' },
  about: { id: 'about', icon: 'ℹ️', name: 'About & Accuracy', short: 'About', blurb: 'What ScaleLab is, how accurate it is, how your data is handled and how to report a mistake.' },
  practice: { id: 'practice', icon: '🏋️', name: 'Practice Hub', short: 'Practice', param: 't', blurb: 'Question drills, spaced-repetition flashcards, explain-it prompts, spot-the-flaw, timed mocks, an architecture canvas and your readiness score.' },
  behavioral: { id: 'behavioral', icon: '🗣️', name: 'Behavioural Interviews', short: 'Behavioural', param: 't', blurb: 'STAR, a story bank, the questions everybody gets, follow-ups, a spoken drill, and preparation for Google, Microsoft, banks and consultancies.' },
  cs: { id: 'cs', icon: '🧠', name: 'Core CS & APIs', short: 'Core CS', param: 'c', blurb: 'Operating systems, networking, transactions, Java and its concurrency, database internals and API design: the fundamentals interviewers still ask.' },
  frontend: { id: 'frontend', icon: '🖥️', name: 'Frontend Interviews', short: 'Frontend', param: 'f', blurb: 'Frontend system design, rendering, React, state, performance, accessibility, security and offline.' },
  fesd: { id: 'fesd', icon: '🖥️', name: 'Frontend System Design', short: 'FE System Design', param: 'm', blurb: 'Nine modules, 180 topics: rendering, performance, state, networking, architecture, caching, security, accessibility and observability, with five live demos.' },
  career: { id: 'career', icon: '🎯', name: 'Career & Offers', short: 'Career', param: 't', blurb: 'Resume deep dives, code-review and take-home rounds, Agile and Scrum, negotiation and a study strategy that works.' },
  foundations: { id: 'foundations', icon: '🧱', name: 'Data & Infra Foundations', short: 'Foundations', param: 't', blurb: 'Bloom filters, sketches, batch vs stream, object storage, containers, ACID vs BASE, consensus and LLM basics.' },
  lld: { id: 'lld', icon: '⌨️', name: 'Machine Coding', short: 'Machine Coding', param: 'k', blurb: 'How to run the low-level design round, and 32 problems with runnable code and tests in the browser: OOD, patterns, data structures, async concurrency and SOLID refactors.' },
  problems: { id: 'problems', icon: '🧩', name: 'Design Problems', short: 'Design Problems', param: 'q', blurb: 'Sixty-one system-design interview problems, each solved step by step with estimates, diagrams, deep dives and follow-ups.' },
  jslab: { id: 'jslab', icon: '🟨', name: 'JavaScript Interview Labs', short: 'JS Labs', param: 't', blurb: 'this, the closure loop bug, == vs ===, shallow vs deep copy, Promise.all/any/race and debounce vs throttle, with real code running in each demo.' },
  nodelab: { id: 'nodelab', icon: '🟢', name: 'Node.js Interview Labs', short: 'Node Labs', param: 't', blurb: 'Execution order, blocking the event loop with a Worker, streams and backpressure, rate limiting and caching, each with a simulator.' },
  react: { id: 'react', icon: '⚛️', name: 'React Deep Dive', short: 'React', param: 't', blurb: 'useState, rendering and keys, useEffect, useRef, Context, useReducer, Redux vs Zustand, useMemo, useCallback and performance, each with a live demo that counts re-renders.' },
  reactbuild: { id: 'reactbuild', icon: '🛠️', name: 'React Machine Coding', short: 'React Build', param: 't', blurb: 'Build what the coding round asks for: search multi-select, tag input, multi-step form, data table, Kanban, file explorer, toasts, a virtual DOM diff and rapid-fire React bugs.' },
  qa: { id: 'qa', icon: '🎤', name: 'Interview Q&A', short: 'Interview Q&A', param: 't', blurb: 'Real interview questions answered: your project, Lambda vs cron, Context, Redux, the event loop, closures, promises, useEffect and a string coding question, each with a 30-second answer.' },
  realtime: { id: 'realtime', icon: '🚨', name: 'Real-Time Questions', short: 'Real-time', param: 'q', blurb: 'Real situations from JavaScript, TypeScript, React, Node.js, Python, AWS, databases, DevOps, system design and security, at the level of 7 years of experience. Each has a spoken answer, follow-ups and a timed mock mode.' },
  feqa: { id: 'feqa', icon: '🎬', name: 'Frontend Scenario Questions', short: 'FE scenarios', param: 't', blurb: 'Fifteen real-world frontend questions asked in 2026: 100k rows, memory leaks, migrations, A/B tests, real-time updates and more. Each has an animated simulator, a detailed answer and five follow-ups.' },
  interview: { id: 'interview', icon: '🧭', name: 'Interview Prep', short: 'Interview Prep', param: 't', blurb: 'A day-by-day study plan, the answer framework for system-design rounds, and a back-of-envelope estimation toolkit.' },
  playbook: { id: 'playbook', icon: '📘', name: 'Scaling Playbook', short: 'Playbook', param: 't', blurb: 'Scale, data, reliability and architecture lessons with a live simulator each.' },
  arch: { id: 'arch', icon: '🏗️', name: 'Architectures', short: 'Architectures', param: 'a', blurb: 'Ten architecture styles, animated, with real-world examples and trade-offs.' },
  systems: { id: 'systems', icon: '🌍', name: 'System Designs', short: 'System Designs', param: 's', blurb: 'Twitter, Discord, Dropbox, Amazon, Razorpay, Google Drive and Spotify, animated, with every fact labelled by evidence.' },
  library: { id: 'library', icon: '🏛️', name: 'Library', short: 'Library', param: 'b', blurb: 'Twenty landmark systems in plain English, from GFS to Kubernetes, plus engineering articles, company blogs, books and courses.' },
  patterns: { id: 'patterns', icon: '🧩', name: 'Design Patterns', short: 'Patterns', param: 'p', blurb: 'Classic GoF and modern patterns, each with an animation, a simulation you can play with, everyday examples and code in JavaScript and Python.' },
  node: { id: 'node', icon: '🟢', name: 'Node.js Visual Guide', short: 'Node.js', param: 'n', blurb: 'Event loop, events, middleware, JWT and CORS — watched step by step.' },
  js: { id: 'js', icon: '🟨', name: 'JavaScript Deep Dive', short: 'JavaScript', param: 't', blurb: 'Hoisting, closures, the event loop, promises, async/await, arrays, strings and classes, animated step by step.' },
  jsprep: { id: 'jsprep', icon: '🎯', name: 'JavaScript Interviews', short: 'JS interviews', param: 'j', blurb: 'Closures, the event loop, async, CORS, Node, live-coding utilities and coding problems, with output puzzles and a question bank.' },
  jsmethods: { id: 'jsmethods', icon: '🧪', name: 'JS Array & String Methods', short: 'JS Methods', param: 't', blurb: '31 array and string methods, each animated step by step: push, map, filter, reduce, slice, split and more.' },
  jsall: { id: 'jsall', icon: '🟨', name: 'JS Methods: Array, String & Object (complete)', short: 'JS Methods (all)', param: 't', blurb: 'Every Array, String and Object method, 118 in all: press play to watch what it does, then edit the example and run it in your browser.' },
  pymethods: { id: 'pymethods', icon: '🐍', name: 'Python Methods: list, str, dict, tuple & set', short: 'Python Methods', param: 't', blurb: 'Every list, str, dict, tuple and set method, 149 in all, animated, with runnable examples (Python runs in your browser).' },
  pytypes: { id: 'pytypes', icon: '🧬', name: 'Python Data Types Explained', short: 'Python Types', param: 't', blurb: 'int, float, str, list, tuple, dict, set, bool, None and more: mutability, truthiness, copying and when to use which, with runnable examples.' },
  oop: { id: 'oop', icon: '🏛️', name: 'OOP in JavaScript & Python', short: 'OOP', param: 't', blurb: 'Eighteen OOP topics from classes to immutability, each explained with an analogy and the same idea in JavaScript and Python, runnable in your browser.' },
  jses: { id: 'jses', icon: '🕰️', name: 'ES6 → ES2026', short: 'ES versions', param: 't', blurb: 'Every ECMAScript edition since 2015, with before-and-after code and live labs.' },
  aws: { id: 'aws', icon: '☁️', name: 'AWS Visual Guide', short: 'AWS', param: 't', blurb: 'AWS services and design topics as animated before/after stories, with labs, code and interview Q&A.' },
  sql: { id: 'sql', icon: '🗄️', name: 'SQL Lab', short: 'SQL', param: 'l', blurb: 'Run real SQL in your browser: animated WHERE, joins and GROUP BY, a click-to-build query maker and challenges.' },
  sqlcourse: { id: 'sqlcourse', icon: '🗃️', name: 'SQL Course', short: 'SQL Course', param: 't', blurb: 'From SELECT to window functions, transactions and nine interview patterns, on real in-browser SQLite with auto-checked practice.' },
  fullstack: { id: 'fullstack', icon: '🧰', name: 'Full-Stack Skills', short: 'Full-Stack', param: 't', blurb: 'What an ORM does, unit tests, UI component tests, what coverage really tells you and where to deploy, whatever framework you use.' },
  security: { id: 'security', icon: '🔐', name: 'Cyber Security', short: 'Security', param: 't', blurb: 'Animated attacks and live simulators: cryptography, identity and defence you can try safely.' },
  ...Object.fromEntries(TRACKS.map((t) => [t.ep, { id: t.ep, icon: t.icon, name: `${t.name} Fundamentals`, short: t.name, param: 't', blurb: `${t.lessons} animated lessons with definitions, real-world examples, step-through simulations and interview Q&A.` }])),
  devstack: { id: 'devstack', icon: '🗺️', name: 'Python & Backend (all topics)', short: 'Backend topics', param: 't', blurb: 'One page that lists every Python and backend technology, each with its own lessons: Python, Django, DRF, FastAPI, pytest, REST, GraphQL, Docker and CI/CD.' },
  python: { id: 'python', icon: '🐍', name: 'Python', short: 'Python', param: 't', blurb: 'Generators, decorators, the GIL, asyncio, references and copying, data structures, context managers, classes, exceptions and memory, with step-through tracers.' },
  django: { id: 'django', icon: '🎸', name: 'Django', short: 'Django', param: 't', blurb: 'Models and relationships, ORM and query tools, transactions, middleware, auth and CSRF, signals, caching, views, migrations, Celery and deployment settings.' },
  drf: { id: 'drf', icon: '🧰', name: 'Django REST Framework', short: 'DRF', param: 't', blurb: 'Serializers and viewsets, authentication and permissions, pagination, filtering and throttling.' },
  fastapi: { id: 'fastapi', icon: '⚡', name: 'FastAPI', short: 'FastAPI', param: 't', blurb: 'Learn FastAPI from your first endpoint to production: parameters, Pydantic, errors, dependency injection, settings, auth, databases, OpenAPI, testing, background jobs, caching, observability and deployment.' },
  pytest: { id: 'pytest', icon: '🧪', name: 'Testing with pytest', short: 'pytest', param: 't', blurb: 'Fixtures, mocking and test doubles, and a test strategy that stays fast and trustworthy.' },
  restapi: { id: 'restapi', icon: '🧭', name: 'REST API Design', short: 'REST API', param: 't', blurb: 'Resources, status codes, errors, idempotency, versioning and caching headers.' },
  graphql: { id: 'graphql', icon: '🕸️', name: 'GraphQL', short: 'GraphQL', param: 't', blurb: 'Schema and resolvers, GraphQL vs REST, DataLoader, query security, marketplace schema design, the Apollo cache and persisted queries.' },
  docker: { id: 'docker', icon: '🐳', name: 'Docker', short: 'Docker', param: 't', blurb: 'Layers and caching, multi-stage small and secure images, Compose networking and volumes.' },
  cicd: { id: 'cicd', icon: '🔁', name: 'CI/CD & Deployment', short: 'CI/CD', param: 't', blurb: 'Pipelines, deployment strategies, safe database migrations and secrets in the release flow.' },
  gitcicd: { id: 'gitcicd', icon: '🌿', name: 'Git & CI/CD', short: 'Git & CI/CD', param: 'l', blurb: 'Every Git command animated on a live commit graph, plus pipelines, gates and deployments you can break on purpose.' },
  netflix: { id: 'netflix', icon: '🎬', name: 'Netflix', short: 'Netflix', blurb: 'Streaming at scale: CDN, encoding and a million concurrent viewers.' },
  whatsapp: { id: 'whatsapp', icon: '💬', name: 'WhatsApp', short: 'WhatsApp', blurb: 'Messaging at scale: connections, relays and delivery receipts.' },
  phonepe: { id: 'phonepe', icon: '💸', name: 'PhonePe', short: 'PhonePe', blurb: 'UPI payments at scale: ledgers, retries and exactly-once money.' },
  uber: { id: 'uber', icon: '🚕', name: 'Uber', short: 'Uber', blurb: 'Ride hailing: change the rider count, take servers, zones or regions down, and see the impact.' },
  youtube: { id: 'youtube', icon: '▶️', name: 'YouTube', short: 'YouTube', blurb: 'Video platform: upload, transcode, serve and break it server by server.' },
  instagram: { id: 'instagram', icon: '📸', name: 'Instagram', short: 'Instagram', blurb: 'Photo feeds: fan-out, caches and what breaks when a region goes down.' },
  urlshort: { id: 'urlshort', icon: '🔗', name: 'URL Shortener', short: 'URL Shortener', blurb: 'Keys, caching, rate limits and sharding: build a link shortener and break it on purpose.' },
  incidents: { id: 'incidents', icon: '🚨', name: 'Incident Lab', short: 'Incidents', blurb: 'You are on call: 19 famous and realistic outages, each with graded decisions and a postmortem.' },
  defense: { id: 'defense', icon: '🛡️', name: 'Defense Lab', short: 'Defense', blurb: 'A live attack is under way: pick the right tools against DDoS, clickjacking, bots, SQL injection and more.' },
  checkout: { id: 'checkout', icon: '💳', name: 'Charge Once', short: 'Charge Once', blurb: 'Payments that never double-charge: idempotency, outbox, webhooks and reconciliation.' },
  flashsale: { id: 'flashsale', icon: '⚡', name: 'Flash Sale', short: 'Flash Sale', blurb: '2 million shoppers, 1,000 phones: never oversell, and turn losers away cheaply.' },
  rail: { id: 'rail', icon: '🚆', name: 'Rail Rush', short: 'Rail Rush', blurb: 'Tatkal-style 10 AM booking: one berth, one passenger, even when payments arrive late.' },
  livematch: { id: 'livematch', icon: '🏏', name: 'Live Match', short: 'Live Match', blurb: '30 million fans watching one score: every update shown once and in order.' },
  hotstar: { id: 'hotstar', icon: '🏏', name: 'JioHotstar', short: 'JioHotstar', blurb: 'Live cricket: tens of millions of fans arrive within minutes, and autoscaling is too slow.' },
  amazon: { id: 'amazon', icon: '🛒', name: 'Amazon', short: 'Amazon', blurb: 'Shopping and Prime Day: quorums, order queues and one item that everybody wants.' },
  spotify: { id: 'spotify', icon: '🎧', name: 'Spotify', short: 'Spotify', blurb: 'Music and play counts: start a song at once, and count every play, because plays are paid.' },
  discord: { id: 'discord', icon: '🎮', name: 'Discord', short: 'Discord', blurb: 'Giant live communities: one message for a million screens, relays and hot partitions.' },
  dropbox: { id: 'dropbox', icon: '📦', name: 'Dropbox', short: 'Dropbox', blurb: 'File sync and storage: 4 MB blocks, a journal of changes and disks that never lose a file.' },
  chatgpt: { id: 'chatgpt', icon: '✨', name: 'ChatGPT', short: 'ChatGPT', blurb: 'AI answers on GPUs: batching, prompt caches and one very busy PostgreSQL primary.' },
  swiggy: { id: 'swiggy', icon: '🛵', name: 'Swiggy', short: 'Swiggy', blurb: 'Food delivery: match orders with riders, survive rain at dinner time, and save every minute of waiting.' },
  zerodha: { id: 'zerodha', icon: '📈', name: 'Zerodha', short: 'Zerodha', blurb: 'Stock trading: everybody arrives at 9:15. Ready-made answers, separate silos and cables to the exchange.' },
  dream11: { id: 'dream11', icon: '🏆', name: 'Dream11', short: 'Dream11', blurb: 'Fantasy sports: millions edit their teams minutes before the first ball, and one slow shard can ruin it.' },
  aadhaar: { id: 'aadhaar', icon: '🪪', name: 'Aadhaar', short: 'Aadhaar', blurb: 'National identity: a quick yes or no for billions of checks, and one very large search for duplicates.' },
  casestudies: { id: 'casestudies', icon: '🗺️', name: 'Compare Case Studies', short: 'Case studies', blurb: 'Every system side by side: what is hard about it, the key idea and where the data lives.' },
  booking: { id: 'booking', icon: '🎟️', name: 'Ticket Booking', short: 'Ticketing', blurb: 'BookMyShow / redBus style: sell every seat exactly once.' },
};

export const CASE_IDS = ['checkout', 'flashsale', 'rail', 'livematch', 'netflix', 'whatsapp', 'phonepe', 'booking', 'uber', 'youtube', 'instagram', 'hotstar', 'amazon', 'spotify', 'discord', 'dropbox', 'chatgpt', 'swiggy', 'zerodha', 'dream11', 'aadhaar', 'urlshort', 'incidents', 'defense'];

/* Mega-menu structure, organised around the labs and the three learning journeys. Every section appears
   exactly once. `hub` is the page a group's breadcrumb links to, where the group has one. */
export const GROUPS = [
  { id: 'labs', label: 'Engineering Labs', icon: '🧪', hub: 'labs', blurb: 'Simulators you can push until they break.', columns: [
    { heading: 'Hands-on', items: ['labs', 'incidents', 'defense', 'sql', 'jslab', 'nodelab'] },
    { heading: 'Interview Atlases', items: [], links: [
      { href: '/react-atlas/index.html', icon: '⚛️', name: 'React Interview Atlas', blurb: 'Visual React guide: reconciliation, hooks, re-renders, React 19, with 10 live labs and 41 flip cards.' },
      { href: '/node-atlas/index.html', icon: '🟢', name: 'Node.js Interview Atlas', blurb: 'Event-loop order, blocking, streams, middleware, cluster and JWT in 7 live labs, plus 36 flip cards.' },
      { href: '/aws-atlas/index.html', icon: '☁️', name: 'AWS Interview Atlas', blurb: 'IAM, VPC, auto scaling, S3, Lambda, queues, DNS, CDN, databases and monitoring in 20 live labs, plus 66 flip cards.' },
      { href: '/dynamodb-atlas/index.html', icon: '⚡', name: 'DynamoDB Interview Atlas', blurb: 'Partition keys, Query vs Scan, capacity units, single-table design, GSIs and consistency in 8 live labs, plus 35 flip cards.' },
    ] },
  ] },
  { id: 'design', label: 'System Design', icon: '🏛️', blurb: 'Distributed systems, scale, data and reliability.', columns: [
    { heading: 'Learn', items: ['basics', 'playbook', 'foundations', 'arch', 'patterns'] },
    { heading: 'Study real designs', items: ['problems', 'systems', 'library'] },
  ] },
  { id: 'fullstack', label: 'Full-Stack', icon: '🧰', blurb: 'The language, the frameworks, the database and the deploy.', columns: [
    { heading: 'Frontend & JavaScript', items: ['js', 'jses', 'jsmethods', 'jsall', 'react', 'reactbuild', 'frontend', 'fesd'] },
    { heading: 'Fundamentals', items: TRACKS.map((t) => t.ep) },
    { heading: 'Node.js & Python', items: ['node', 'devstack', 'python', 'pymethods', 'pytypes', 'django', 'drf', 'fastapi', 'pytest', 'restapi', 'graphql'] },
    { heading: 'Data, cloud & practice', items: ['sqlcourse', 'aws', 'docker', 'cicd', 'gitcicd', 'security', 'fullstack', 'oop'] },
  ] },
  { id: 'interview', label: 'Interview Prep', icon: '🎤', hub: 'interview', blurb: 'Plan your preparation and practise each round.', columns: [
    { heading: 'Plan and practise', items: ['interview', 'practice', 'behavioral', 'career', 'cheatsheet'] },
    { heading: 'Rounds and questions', items: ['lld', 'jsprep', 'cs', 'realtime', 'feqa', 'qa'] },
  ] },
  { id: 'cases', label: 'Case Studies', icon: '🗺️', hub: 'casestudies', blurb: 'How real products handle the hard part.', columns: [
    { heading: 'Money & booking', items: ['casestudies', 'checkout', 'phonepe', 'booking', 'rail', 'flashsale'] },
    { heading: 'Media & social', items: ['netflix', 'youtube', 'hotstar', 'livematch', 'spotify', 'instagram', 'whatsapp', 'discord'] },
    { heading: 'Marketplaces & infrastructure', items: ['uber', 'swiggy', 'amazon', 'zerodha', 'dream11', 'aadhaar', 'dropbox', 'chatgpt', 'urlshort'] },
  ] },
  { id: 'more', label: 'More', icon: '✨', blurb: 'Your progress and how the site works.', columns: [
    { heading: 'Site', items: ['progress', 'about'] },
  ] },
];

export const groupOf = (ep) => GROUPS.find((g) => g.columns.some((c) => c.items.includes(ep)));

export const isSection = (ep) => ep === 'home' || Boolean(SECTIONS[ep]);

/* ---------- URLs ----------
   Canonical form is a path: /playbook/load-balancer, /practice/drill, /  (home).
   Legacy ?ep=playbook&t=load-balancer links still resolve and are rewritten to the path form on load. */
export const hrefFor = (ep, item) => {
  if (!ep || ep === 'home') return '/';
  return `/${ep}${item && SECTIONS[ep]?.param ? `/${encodeURIComponent(item)}` : ''}`;
};

const pathParts = () => location.pathname.split('/').filter(Boolean).map((x) => { try { return decodeURIComponent(x); } catch { return x; } });

export const readRoute = () => {
  try {
    const q = new URLSearchParams(location.search);
    const legacy = q.get('ep');
    if (legacy) {
      if (!isSection(legacy)) return { ep: 'home', item: null };
      const p = SECTIONS[legacy]?.param;
      return { ep: legacy, item: p ? q.get(p) : null };
    }
    const [ep, item] = pathParts();
    if (!ep || !SECTIONS[ep]) return { ep: 'home', item: null };
    return { ep, item: SECTIONS[ep].param ? item || null : null };
  } catch { return { ep: 'home', item: null }; }
};

/* Read a section's own URL parameter (its item id) from either URL form. */
export const getParam = (name) => {
  try {
    const q = new URLSearchParams(location.search).get(name);
    if (q) return q;
    const [ep, item] = pathParts();
    return ep && SECTIONS[ep]?.param === name ? item || null : null;
  } catch { return null; }
};

/* Update the address bar for the current section without adding a history entry. `extra` = other query params. */
export const replaceItem = (ep, item, extra) => {
  try {
    const qs = extra && Object.keys(extra).length ? `?${new URLSearchParams(extra)}` : '';
    history.replaceState(null, '', hrefFor(ep, item) + qs);
    window.dispatchEvent(new Event('sl:url'));
  } catch { /* ignore */ }
};

/* Rewrite an old ?ep= URL to the canonical path once, keeping any extra params. */
export const canonicalise = () => {
  try {
    const q = new URLSearchParams(location.search);
    const ep = q.get('ep');
    if (!ep) return;
    const { item } = readRoute();
    const p = SECTIONS[ep]?.param;
    q.delete('ep'); if (p) q.delete(p);
    const rest = q.toString();
    history.replaceState(null, '', hrefFor(isSection(ep) ? ep : 'home', item) + (rest ? `?${rest}` : ''));
  } catch { /* ignore */ }
};
