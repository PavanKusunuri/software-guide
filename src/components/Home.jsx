import { useMemo } from 'react';
import { motion } from 'framer-motion';
import Hero from './Hero.jsx';
import { SECTIONS, CASE_IDS } from '../nav/routes.js';
import { byKey, COUNTS, COUNT_LABEL } from '../nav/searchIndex.js';
import { Link } from '../nav/NavContext.jsx';
import { LESSONS } from '../playbook/content/index.js';

const PATHS = [
  { id: 'scale', icon: '🚀', title: 'Scale to a million users', level: 'Beginner', blurb: 'The classic journey from one server to a system that grows.',
    steps: ['playbook:vertical-horizontal', 'playbook:load-balancer', 'playbook:redis-cache', 'playbook:queues', 'playbook:replication', 'playbook:sharding'] },
  { id: 'data', icon: '🗄️', title: 'Databases & transactions', level: 'Intermediate', blurb: 'Keep data correct and fast while many users change it at once.',
    steps: ['playbook:indexes', 'playbook:acid', 'playbook:isolation-levels', 'playbook:locking', 'playbook:wal', 'playbook:mvcc'] },
  { id: 'reliable', icon: '🛡️', title: 'Build it to survive', level: 'Intermediate', blurb: 'Timeouts, retries, breakers and chaos: stay up when parts fail.',
    steps: ['playbook:timeouts-retries', 'playbook:circuit-breaker', 'playbook:bulkheads', 'playbook:idempotency', 'playbook:graceful-degradation', 'playbook:chaos'] },
  { id: 'code', icon: '🧩', title: 'Write cleaner code', level: 'Beginner', blurb: 'Patterns and principles that make code easy to change and test.',
    steps: ['playbook:solid', 'playbook:dependency-injection', 'patterns:strategy', 'patterns:observer', 'patterns:decorator', 'patterns:factory-method'] },
  { id: 'secure', icon: '🔐', title: 'Secure your app', level: 'Beginner', blurb: 'The attacks that matter most, and the habits that stop them.',
    steps: ['security:owasp-top-10', 'security:sql-injection', 'security:xss', 'security:password-hashing', 'security:jwt-security', 'security:secrets-management'] },
  { id: 'aws', icon: '☁️', title: 'AWS from zero', level: 'Beginner', blurb: 'Why each core service exists, one animated story at a time.',
    steps: ['aws:iam', 'aws:vpc', 'aws:ec2', 'aws:s3', 'aws:rds', 'aws:lambda'] },
];

const STEPS = [
  { icon: '🎮', t: 'Play', d: 'Every topic starts with a simulator. Move a slider, press a button, watch it break.' },
  { icon: '💡', t: 'Understand', d: 'Plain-English explanations, the trade-offs, and real code you can copy.' },
  { icon: '🧠', t: 'Prove it', d: 'A quick check at the end of each lesson. Your progress is saved in this browser.' },
];

const readDone = () => { try { return JSON.parse(localStorage.getItem('scalelab.playbook.done') || '[]'); } catch { return []; } };

function Progress() {
  const done = useMemo(readDone, []);
  if (!done.length) return null;
  const next = LESSONS.find((l) => !done.includes(l.id));
  const pct = Math.round((done.length / LESSONS.length) * 100);
  return (
    <motion.section className="hm-progress" initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} aria-label="Your progress">
      <div>
        <b>Welcome back 👋</b>
        <p>You’ve passed <strong>{done.length}</strong> of {LESSONS.length} Playbook quick-checks.</p>
        <div className="hm-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${pct}%` }} /></div>
      </div>
      {next && <Link ep="playbook" item={next.id} className="btn primary">Continue: {next.title} →</Link>}
    </motion.section>
  );
}

/* The whole site, grouped by technology. Every section appears once; Atlases are standalone pages. */
const A = (href, icon, name, blurb) => ({ href, icon, name, blurb, atlas: true });
const TRACKS = [
  { id: 'interview', icon: '🧭', title: 'Interview prep', blurb: 'Plan, practise and answer well.', items: ['interview', 'realtime', 'qa', 'practice', 'behavioral', 'career', 'cheatsheet'] },
  { id: 'react', icon: '⚛️', title: 'React & frontend', blurb: 'Hooks, rendering, state and frontend design.', items: ['react', A('/react-atlas/', '⚛️', 'React Interview Atlas', '10 labs, 41 flip cards'), 'frontend'] },
  { id: 'js', icon: '🟨', title: 'JavaScript', blurb: 'The language, step by step, then the interview questions.', items: ['js', 'jsprep', 'jslab', 'jsmethods', 'jsall', 'jses'] },
  { id: 'node', icon: '🟢', title: 'Node.js', blurb: 'Event loop, streams, middleware, scaling.', items: ['node', 'nodelab', A('/node-atlas/', '🟢', 'Node.js Interview Atlas', '7 labs, 36 flip cards')] },
  { id: 'python', icon: '🐍', title: 'Python & backend', blurb: 'One page per technology.', items: ['devstack', 'python', 'pymethods', 'pytypes', 'django', 'drf', 'fastapi', 'pytest', 'restapi', 'graphql'] },
  { id: 'cloud', icon: '☁️', title: 'Cloud & DevOps', blurb: 'Run it, ship it, secure it.', items: ['aws', A('/aws-atlas/', '☁️', 'AWS Interview Atlas', '11 labs, 43 flip cards'), 'docker', 'cicd', 'gitcicd', 'security'] },
  { id: 'data', icon: '🗄️', title: 'Databases', blurb: 'SQL by running it, and DynamoDB design.', items: ['sql', 'sqlcourse', A('/dynamodb-atlas/', '⚡', 'DynamoDB Interview Atlas', '8 labs, 35 flip cards')] },
  { id: 'design', icon: '🏛️', title: 'System design & core CS', blurb: 'Scale systems and write clean code.', items: ['problems', 'playbook', 'foundations', 'arch', 'systems', 'patterns', 'oop', 'lld', 'cs'] },
];

function TrackRow({ it }) {
  if (typeof it === 'string') {
    const s = SECTIONS[it];
    return (
      <li><Link ep={it} className="hm-row"><span className="hm-row-icon" aria-hidden="true">{s.icon}</span><span className="hm-row-main"><b>{s.name}</b><small>{COUNT_LABEL[it]}</small></span></Link></li>
    );
  }
  return (
    <li><a href={it.href} className="hm-row"><span className="hm-row-icon" aria-hidden="true">{it.icon}</span><span className="hm-row-main"><b>{it.name}</b><small>{it.blurb}</small></span><span className="hm-tag">Atlas</span></a></li>
  );
}

function Tracks() {
  return (
    <section id="explore" className="hm-sec" aria-labelledby="hm-explore-h">
      <div className="hm-head"><span className="eyebrow">🧭 Explore</span><h2 id="hm-explore-h">Pick a technology</h2><p>Everything is grouped by what you want to learn. An <b>Atlas</b> is a single long interactive page with labs and flip cards; the other entries are step-by-step lessons.</p></div>
      <div className="hm-tracks">
        {TRACKS.map((t) => (
          <motion.article key={t.id} className="hm-track" initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }}>
            <header><span aria-hidden="true">{t.icon}</span><div><h3>{t.title}</h3><p>{t.blurb}</p></div></header>
            <ul>{t.items.map((it) => <TrackRow key={typeof it === 'string' ? it : it.href} it={it} />)}</ul>
          </motion.article>
        ))}
        <motion.article className="hm-track" initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }}>
          <header><span aria-hidden="true">🏢</span><div><h3>Case studies</h3><p>{COUNTS.cases} real products and drills, end to end.</p></div></header>
          <div className="hm-chips">{CASE_IDS.map((id) => <Link key={id} ep={id} className="hm-chip">{SECTIONS[id].icon} {SECTIONS[id].name}</Link>)}</div>
        </motion.article>
      </div>
    </section>
  );
}

export default function Home() {
  const stats = [
    ['playbook', COUNTS.playbook, 'Playbook lessons'], ['patterns', COUNTS.patterns, 'Design patterns'], ['aws', COUNTS.aws, 'AWS services'],
    ['security', COUNTS.security, 'Security lessons'], ['arch', COUNTS.arch, 'Architecture styles'], ['node', COUNTS.node, 'Node.js lessons'], ['js', COUNTS.js + COUNTS.jses, 'JavaScript lessons'], ['netflix', COUNTS.cases, 'Case studies'],
  ];
  return (
    <>
      <Hero />

      <div className="hm">
        <Progress />

        <ul className="hm-stats" aria-label="What’s inside">
          {stats.map(([ep, n, label]) => <li key={label}><Link ep={ep}><b>{n}</b><span>{label}</span></Link></li>)}
        </ul>

        <Tracks />

        <section id="paths" className="hm-sec" aria-labelledby="hm-paths-h">
          <div className="hm-head"><span className="eyebrow">🗺️ Guided paths</span><h2 id="hm-paths-h">Not sure where to start? Follow a path</h2><p>Six steps each, in a sensible order, hand-picked from across the whole site.</p></div>
          <div className="hm-paths">
            {PATHS.map((p) => {
              const steps = p.steps.map((k) => byKey[k]).filter(Boolean);
              return (
                <motion.article key={p.id} className="hm-path" initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }}>
                  <header><span aria-hidden="true">{p.icon}</span><div><h4>{p.title}</h4><em>{p.level} · {steps.length} steps</em></div></header>
                  <p>{p.blurb}</p>
                  <ol>{steps.map((it) => <li key={it.key}><Link ep={it.ep} item={it.item}>{it.title}</Link></li>)}</ol>
                  <Link ep={steps[0].ep} item={steps[0].item} className="btn small">Start this path →</Link>
                </motion.article>
              );
            })}
          </div>
        </section>

        <section className="hm-sec" aria-labelledby="hm-how-h">
          <div className="hm-head"><span className="eyebrow">⚙️ How it works</span><h2 id="hm-how-h">Learn by doing, not by reading</h2></div>
          <div className="hm-how">{STEPS.map((s) => <div key={s.t}><span aria-hidden="true">{s.icon}</span><b>{s.t}</b><p>{s.d}</p></div>)}</div>
        </section>
      </div>
    </>
  );
}
