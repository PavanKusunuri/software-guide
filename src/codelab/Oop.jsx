import { useCallback, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import GEN from './generated.json';
import Runner from './Runner.jsx';
import { Index, readParam, rich, scrollTop, useUrlState } from './ui.jsx';
import { OOP_GROUPS, OOP_TOPICS } from './data/oop.js';
import '../playbook/playbook.css';
import '../patterns/patterns.css';
import './codelab.css';
import { LessonTitle, PageTitle } from '../components/Heading.jsx';

const pad = (n) => String(n).padStart(2, '0');

const PILLARS = [
  { id: 'encapsulation', t: 'Encapsulation', d: 'Hide the insides, expose a clean door.', c: '#ff7a59' },
  { id: 'inheritance', t: 'Inheritance', d: 'Reuse and extend a parent class.', c: '#4cc9f0' },
  { id: 'polymorphism', t: 'Polymorphism', d: 'Same call, different behaviour.', c: '#3ddc84' },
  { id: 'abstraction', t: 'Abstraction', d: 'Show what, hide how.', c: '#b57bff' },
];

/* JavaScript vs Python syntax cheat sheet */
const SYNTAX = [
  ['Define a class', 'class Dog { }', 'class Dog:'],
  ['Constructor', 'constructor(name) { }', 'def __init__(self, name):'],
  ['Create an object', 'new Dog("Rex")', 'Dog("Rex")'],
  ['Current object', 'this', 'self (explicit first parameter)'],
  ['Instance field', 'this.name = name', 'self.name = name'],
  ['Method', 'bark() { }', 'def bark(self):'],
  ['Inherit', 'class Dog extends Animal', 'class Dog(Animal):'],
  ['Call the parent', 'super(name)  /  super.eat()', 'super().__init__(name)  /  super().eat()'],
  ['Static / class member', 'static total = 0', 'total = 0  (class body)  +  @classmethod / @staticmethod'],
  ['Private', '#secret (enforced)', '_secret (convention), __secret (name-mangled)'],
  ['Getter / setter', 'get x() { }  /  set x(v) { }', '@property  /  @x.setter'],
  ['Text form', 'toString()', '__str__ (friendly), __repr__ (developer)'],
  ['Check the type', 'x instanceof Dog', 'isinstance(x, Dog)'],
  ['Abstract class', 'no keyword (new.target trick, or TypeScript)', 'ABC + @abstractmethod'],
  ['Multiple inheritance', 'no: use mixin functions', 'yes: class C(A, B)'],
  ['Operator overloading', 'not supported', '__add__, __eq__, __lt__ …'],
];

export default function Oop() {
  const [id, setId] = useState(() => readParam('t', (v) => OOP_TOPICS.some((x) => x.id === v), OOP_TOPICS[0].id));
  useUrlState('oop', id);
  const go = useCallback((to) => { setId(to); scrollTop('oop-top'); }, []);

  const idx = OOP_TOPICS.findIndex((x) => x.id === id);
  const cur = OOP_TOPICS[idx];
  const grp = OOP_GROUPS.find((g) => g.id === cur.group);
  const prev = OOP_TOPICS[idx - 1]; const next = OOP_TOPICS[idx + 1];
  const js = GEN[`oop.${id}.js`]; const py = GEN[`oop.${id}.py`];

  const groups = useMemo(() => OOP_GROUPS.map((g) => ({
    ...g, items: OOP_TOPICS.filter((t) => t.group === g.id).map((t) => ({ id: t.id, label: t.title, title: t.tagline })),
  })), []);

  return (
    <>
      <section id="oop" className="section pb-intro">
        <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <span className="eyebrow">🏛️ Object-Oriented Programming</span>
          <PageTitle>OOP in JavaScript and Python, topic by topic, side by side</PageTitle>
          <p>{OOP_TOPICS.length} topics. Each one has a plain-English explanation, an everyday analogy, and <b>the same idea in both languages</b> as code you can edit and run right here.</p>
        </motion.div>

        <div className="dp-intro">
          <div className="dp-card">
            <h3>🧭 What is OOP?</h3>
            <p>Object-oriented programming organises code around <b>objects</b>: bundles of <b>data</b> (what it knows) and <b>behaviour</b> (what it can do). A <b>class</b> is the blueprint; objects are the things built from it.</p>
            <p>It shines when you model many similar things (users, orders, shapes) and want to add new kinds without rewriting old code.</p>
          </div>
          <div className="dp-card">
            <h3>🗺️ A suggested path</h3>
            <ul>
              <li><b>Foundations:</b> classes, constructors, static members, properties.</li>
              <li><b>The four pillars:</b> encapsulation, inheritance (+ overriding), polymorphism, abstraction.</li>
              <li><b>Relationships:</b> composition, mixins, interfaces.</li>
              <li><b>Under the hood:</b> prototypes / MRO, magic methods, errors, copying, immutability.</li>
            </ul>
          </div>
        </div>

        <h3 className="dp-h">🏛️ The four pillars</h3>
        <div className="cl-pillars">
          {PILLARS.map((p) => (
            <button key={p.id} style={{ '--cc': p.c }} onClick={() => go(p.id)}><b>{p.t}</b><span>{p.d}</span></button>
          ))}
        </div>

        <h3 className="dp-h">🔤 JavaScript vs Python syntax at a glance</h3>
        <div className="cl-table-wrap">
          <table className="cl-table cl-syntax">
            <thead><tr><th>Concept</th><th><span className="cl-dot js" /> JavaScript</th><th><span className="cl-dot py" /> Python</th></tr></thead>
            <tbody>{SYNTAX.map((r) => <tr key={r[0]}><td>{r[0]}</td><td><code>{r[1]}</code></td><td><code>{r[2]}</code></td></tr>)}</tbody>
          </table>
        </div>
        <p className="cl-note" style={{ marginTop: 12 }}>Looking for the design side (SOLID, Singleton, Factory…)? See the <b>Design Patterns</b> section. Methods of arrays, strings, lists and dicts are on the <b>JS Methods</b> and <b>Python Methods</b> pages.</p>
      </section>

      <section id="oop-top" className="section pb-layout cl-layout">
        <Index groups={groups} current={id} onPick={go} label="OOP topics" />

        <motion.article key={id} className="pbl" style={{ '--cc': grp.color }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
          <header className="pbl-head">
            <span className="pbl-num">{pad(idx + 1)}</span>
            <div>
              <span className="pbl-cat">{cur.icon} {grp.label}</span>
              <LessonTitle>{cur.title}</LessonTitle>
              <p className="pbl-tag">{cur.tagline}</p>
            </div>
          </header>

          <section className="pbl-callout"><b>🤔 Why it matters</b><p>{rich(cur.why)}</p></section>
          <p className="dp-analogy"><b>🧸 Everyday analogy.</b> {rich(cur.analogy)}</p>

          <section className="pbl-sec">
            <h3><span>📌</span> Key points</h3>
            <ul className="cl-points">{cur.points.map((p, i) => <li key={i}>{rich(p)}</li>)}</ul>
          </section>

          <section className="pbl-sec">
            <h3><span>⌨️</span> The same idea in both languages: edit and run</h3>
            <div className="cl-two">
              <Runner key={`${id}-js`} lang="js" code={js.code} sample={js.out} title="JavaScript" />
              <Runner key={`${id}-py`} lang="py" code={py.code} sample={py.out} title="Python" />
            </div>
          </section>

          <section className="pbl-sec pbl-two">
            <div className="pbl-box use">
              <h4>↔️ How JavaScript and Python differ here</h4>
              <ul>{cur.diff.map((d, i) => <li key={i}>{rich(d)}</li>)}</ul>
            </div>
            <div className="pbl-box watch">
              <h4>💡 Good to know</h4>
              <ul><li>{rich(cur.tip)}</li></ul>
            </div>
          </section>

          <nav className="pbl-nav">
            {prev ? <button onClick={() => go(prev.id)}><small>← Previous</small><b>{pad(idx)} · {prev.title}</b></button> : <span />}
            {next ? <button className="next" onClick={() => go(next.id)}><small>Next →</small><b>{pad(idx + 2)} · {next.title}</b></button> : <span />}
          </nav>
        </motion.article>
      </section>
    </>
  );
}
