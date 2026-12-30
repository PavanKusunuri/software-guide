import { useMemo } from 'react';
import Shell from '../learn/Shell.jsx';
import { rich, Quiz, Code } from '../playbook/kit.jsx';
import { useNav } from '../nav/NavContext.jsx';
import { BASICS, GROUPS } from './index.js';
import { BASIC_DEMOS, Stepper } from './demos.jsx';
import './basics.css';

function Lesson({ lesson, ctx }) {
  const nav = useNav();
  const Demo = BASIC_DEMOS[lesson.demo];
  const cameFromTopic = typeof history !== 'undefined' && history.state?.fromTopic;
  return (
    <>
      {cameFromTopic && <button className="bs-back" onClick={() => history.back()}>← Back to what you were reading</button>}
      <section className="pbl-callout">
        <b>🧩 Picture it</b>
        <p>{rich(lesson.like)}</p>
      </section>

      {lesson.sections.map((s) => (
        <section key={s.h} className="pbl-sec">
          <h3>{s.h}</h3>
          <div className="pbl-prose">{s.p?.map((p) => <p key={p}>{rich(p)}</p>)}</div>
          {s.list && <dl className="bs-list">{s.list.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{rich(d)}</dd></div>)}</dl>}
          {s.code && <Code code={s.code} />}
        </section>
      ))}

      {lesson.steps && <section className="pbl-sec"><h3><span>👣</span> Step through it</h3><Stepper steps={lesson.steps} /></section>}
      {Demo && <section className="pbl-sec"><h3><span>🎮</span> Try it</h3><Demo /></section>}

      <section className="pbl-sec">
        <h3><span>👀</span> Where you have already met this</h3>
        <div className="pbl-prose"><p>{rich(lesson.seen)}</p></div>
        <div className="bs-remember"><b>Remember</b><ul>{lesson.remember.map((r) => <li key={r}>{rich(r)}</li>)}</ul></div>
      </section>

      <section className="pbl-sec">
        <h3><span>🧠</span> Quick check</h3>
        <Quiz key={lesson.id} lesson={lesson} passed={ctx.done.includes(lesson.id)} onPass={ctx.markDone} />
      </section>

      <section className="pbl-sec">
        <h3><span>🚀</span> Now you are ready for</h3>
        <div className="bs-unlocks">
          {lesson.next.map((to) => <button key={to.label} className="btn" onClick={() => nav.go(to.ep, to.t || to.p || to.a || null)}>{to.label} →</button>)}
        </div>
      </section>
    </>
  );
}

export default function Basics() {
  const groups = useMemo(() => GROUPS.map((g) => ({ ...g, items: BASICS.filter((l) => l.group === g.id).map((l) => ({ ...l, tagline: l.q })) })), []);
  return (
    <Shell
      ep="basics" param="t" storeKey="scalelab.basics.done" groups={groups}
      eyebrow="🌱 Start Here" heading="The computer science the other lessons assume"
      intro={`For people who build software but never studied it. ${BASICS.length} short lessons, each with an everyday picture and a quick check. Read them in order, or jump in when a topic sends you here.`}
      render={(l, ctx) => <Lesson lesson={l} ctx={ctx} />}
    />
  );
}
