import { useMemo } from 'react';
import { motion } from 'framer-motion';
import Hero from './Hero.jsx';
import { GROUPS, SECTIONS, CASE_IDS } from '../nav/routes.js';
import { byKey, COUNTS, COUNT_LABEL } from '../nav/searchIndex.js';
import { Link } from '../nav/NavContext.jsx';
import { LESSONS } from '../playbook/content/index.js';

const SAMPLES = {
  playbook: ['load-balancer', 'redis-cache', 'sharding'],
  arch: ['microservices', 'event-driven', 'cqrs'],
  patterns: ['strategy', 'observer', 'factory-method'],
  react: ['usestate', 'usememo', 'redux-zustand'],
  node: ['callstack', 'events', 'middleware'],
  js: ['hoisting', 'eventloop', 'promises'],
  jsprep: ['event-loop', 'closures', 'machine-promise'],
  jses: ['es-overview', 'es2020', 'es2025'],
  aws: ['lambda', 's3', 'iam'],
  security: ['sql-injection', 'xss', 'jwt-security'],
};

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

function SectionCard({ id }) {
  const s = SECTIONS[id];
  return (
    <motion.article className="hm-card" initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }}>
      <Link ep={id} className="hm-card-main">
        <span className="hm-card-icon" aria-hidden="true">{s.icon}</span>
        <span className="hm-card-title"><b>{s.name}</b><em>{COUNT_LABEL[id]}</em></span>
        <span className="hm-card-blurb">{s.blurb}</span>
      </Link>
      <div className="hm-chips" aria-label={`Popular in ${s.name}`}>
        {(SAMPLES[id] || []).map((k) => byKey[`${id}:${k}`]).filter(Boolean).map((it) => <Link key={it.key} ep={id} item={it.item} className="hm-chip">{it.title}</Link>)}
      </div>
      <Link ep={id} className="hm-open">Open {s.short} →</Link>
    </motion.article>
  );
}

function CasesCard() {
  return (
    <motion.article className="hm-card hm-cases" initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }}>
      <Link ep="netflix" className="hm-card-main">
        <span className="hm-card-icon" aria-hidden="true">🏛️</span>
        <span className="hm-card-title"><b>Case Studies</b><em>{COUNTS.cases} products</em></span>
        <span className="hm-card-blurb">See every idea working together inside products you use daily.</span>
      </Link>
      <div className="hm-chips">
        {CASE_IDS.map((id) => <Link key={id} ep={id} className="hm-chip">{SECTIONS[id].icon} {SECTIONS[id].name}</Link>)}
      </div>
      <Link ep="netflix" className="hm-open">Open case studies →</Link>
    </motion.article>
  );
}

const ATLASES = [
  { href: '/react-atlas/', icon: '⚛️', name: 'React Interview Atlas', blurb: '10 live labs: reconciliation, hooks, re-renders, React 19. 41 flip cards.' },
  { href: '/node-atlas/', icon: '🟢', name: 'Node.js Interview Atlas', blurb: '7 live labs: event-loop order, streams, middleware, cluster, JWT. 36 flip cards.' },
  { href: '/aws-atlas/', icon: '☁️', name: 'AWS Interview Atlas', blurb: '11 live labs: IAM, VPC, S3, Lambda, SQS/SNS, RDS. 43 flip cards.' },
  { href: '/dynamodb-atlas/', icon: '⚡', name: 'DynamoDB Interview Atlas', blurb: '8 live labs: partition keys, Query vs Scan, single-table design. 35 flip cards.' },
];

const START_GUIDES = ['react', 'jslab', 'nodelab', 'qa', 'interview', 'js', 'jsprep', 'node', 'frontend', 'aws', 'devstack'];

function StartHere() {
  return (
    <section id="start" className="hm-sec hm-start" aria-labelledby="hm-start-h">
      <div className="hm-head"><span className="eyebrow">👋 Start here</span><h2 id="hm-start-h">Preparing for interviews? Begin with these</h2><p>The React, Node.js, AWS and DynamoDB Atlases are separate interactive pages. Every guide below opens straight from here.</p></div>
      <h3 className="hm-start-h3">Interview Atlases <small>live labs and flip cards</small></h3>
      <div className="hm-grid hm-grid-atlas">
        {ATLASES.map((a) => (
          <a key={a.href} href={a.href} className="hm-card hm-start-card">
            <span className="hm-card-icon" aria-hidden="true">{a.icon}</span>
            <span className="hm-card-title"><b>{a.name}</b></span>
            <span className="hm-card-blurb">{a.blurb}</span>
            <span className="hm-open">Open the Atlas →</span>
          </a>
        ))}
      </div>
      <h3 className="hm-start-h3">Guides and Q&amp;A <small>step-by-step lessons</small></h3>
      <div className="hm-grid">
        {START_GUIDES.map((id) => {
          const s = SECTIONS[id];
          return (
            <Link key={id} ep={id} className="hm-card hm-start-card">
              <span className="hm-card-icon" aria-hidden="true">{s.icon}</span>
              <span className="hm-card-title"><b>{s.name}</b><em>{COUNT_LABEL[id]}</em></span>
              <span className="hm-card-blurb">{s.blurb}</span>
              <span className="hm-open">Open {s.short} →</span>
            </Link>
          );
        })}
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

        <StartHere />

        <section id="explore" className="hm-sec" aria-labelledby="hm-explore-h">
          <div className="hm-head"><span className="eyebrow">🧭 Explore</span><h2 id="hm-explore-h">Pick what you want to learn</h2><p>Three areas, seven sections. Everything is interactive and free to explore in any order.</p></div>
          {GROUPS.map((g) => (
            <div key={g.id} className="hm-group">
              <h3><span aria-hidden="true">{g.icon}</span> {g.label}<small>{g.blurb}</small></h3>
              <div className="hm-grid">
                {g.columns.flatMap((c) => c.items).filter((id) => !CASE_IDS.includes(id)).map((id) => <SectionCard key={id} id={id} />)}
                {g.columns.some((c) => c.items.some((id) => CASE_IDS.includes(id))) && <CasesCard />}
              </div>
            </div>
          ))}
        </section>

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
