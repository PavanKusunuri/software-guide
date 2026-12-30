import { useMemo } from 'react';
import Shell from '../learn/Shell.jsx';
import { rich, Quiz } from '../playbook/kit.jsx';
import { useNav } from '../nav/NavContext.jsx';
import { BASICS, GROUPS } from './index.js';
import { BASIC_DEMOS, Stepper } from './demos.jsx';
import { Watch, Section, Mistakes, Asked } from './Deep.jsx';
import { DEEP } from './deep/index.js';
import './basics.css';

const jump = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

function Lesson({ lesson, ctx }) {
  const nav = useNav();
  const Demo = BASIC_DEMOS[lesson.demo];
  const deep = DEEP[lesson.id];
  const cameFromTopic = typeof history !== 'undefined' && history.state?.fromTopic;
  const parts = [
    deep && ['bs-watch', '🎬 Watch'], ['bs-read', '📖 Understand'], Demo && ['bs-try', '🎮 Try it'],
    deep?.mistakes && ['bs-mistakes', '⚠️ Mistakes'], deep?.asked && ['bs-asked', '🎤 Interview'], ['bs-check', '🧠 Quiz'],
  ].filter(Boolean);
  return (
    <>
      {cameFromTopic && <button className="bs-back" onClick={() => history.back()}>← Back to what you were reading</button>}
      <section className="pbl-callout">
        <b>🧩 Picture it</b>
        <p>{rich(lesson.like)}</p>
      </section>

      <nav className="bs-jump" aria-label="On this page">
        {parts.map(([id, label]) => <button key={id} onClick={() => jump(id)}>{label}</button>)}
      </nav>

      {deep && (
        <section id="bs-watch" className="pbl-sec">
          <h3><span>🎬</span> Watch it happen</h3>
          {deep.watch.map((w) => <Watch key={w.title} item={w} />)}
        </section>
      )}

      <div id="bs-read">
        {lesson.sections.map((s) => <Section key={s.h} section={s} />)}
        {deep?.more?.map((s) => <Section key={s.h} section={s} />)}
      </div>

      {lesson.steps && !deep && <section className="pbl-sec"><h3><span>👣</span> Step through it</h3><Stepper steps={lesson.steps} /></section>}
      {Demo && <section id="bs-try" className="pbl-sec"><h3><span>🎮</span> Try it</h3><Demo /></section>}
      {deep?.mistakes && <section id="bs-mistakes" className="pbl-sec"><h3><span>⚠️</span> Common mistakes</h3><Mistakes items={deep.mistakes} /></section>}
      {deep?.asked && <section id="bs-asked" className="pbl-sec"><h3><span>🎤</span> Asked in interviews</h3><Asked items={deep.asked} /></section>}

      <section className="pbl-sec">
        <h3><span>👀</span> Where you have already met this</h3>
        <div className="pbl-prose"><p>{rich(lesson.seen)}</p></div>
        <div className="bs-remember"><b>Remember</b><ul>{lesson.remember.map((r) => <li key={r}>{rich(r)}</li>)}</ul></div>
      </section>

      <section id="bs-check" className="pbl-sec">
        <h3><span>🧠</span> Quick check</h3>
        <Quiz key={lesson.id} lesson={lesson} passed={ctx.done.includes(lesson.id)} onPass={ctx.markDone} />
        {deep?.checks?.map((quiz, i) => <Quiz key={`${lesson.id}-${i}`} lesson={{ id: lesson.id, quiz }} passed={false} onPass={() => {}} />)}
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
