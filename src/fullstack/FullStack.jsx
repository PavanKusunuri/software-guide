import Shell from '../learn/Shell.jsx';
import { Sec, Related } from '../learn/parts.jsx';
import { rich, Quiz, Code } from '../playbook/kit.jsx';
import { useNav } from '../nav/NavContext.jsx';
import { FS_LESSONS, FS_CATS } from './content.js';
import { FS_DEMOS } from './demos.jsx';
import '../security/security.css';
import './fullstack.css';

const GROUPS = FS_CATS.map((c) => ({ ...c, items: FS_LESSONS.filter((l) => l.cat === c.id) }));

function Lesson({ l, ctx }) {
  const nav = useNav();
  const Demo = FS_DEMOS[l.id];
  return (
    <>
      <section className="pbl-callout"><b>😖 The problem</b><p>{rich(l.problem)}</p></section>

      <Sec icon="🎮" title="Play with it">
        <div className="pbl-demo"><Demo /></div>
        <div className="pbl-try"><b>Try this</b><ol>{l.tryIt.map((t) => <li key={t}>{rich(t)}</li>)}</ol></div>
      </Sec>

      <Sec icon="💡" title="The idea">
        <div className="pbl-prose">{l.idea.map((p) => <p key={p}>{rich(p)}</p>)}</div>
        <div className="pbl-terms">{l.terms.map((t) => <div key={t.t}><b>{t.t}</b><p>{rich(t.d)}</p></div>)}</div>
      </Sec>

      <Sec icon="⚙️" title="How it works">
        <ol className="pbl-steps">{l.steps.map((s, i) => <li key={s.t}><span>{i + 1}</span><div><b>{s.t}</b><p>{rich(s.d)}</p></div></li>)}</ol>
      </Sec>

      <section className="pbl-sec pbl-two">
        <div className="pbl-box use"><h4>✅ Use it when</h4><ul>{l.use.map((u) => <li key={u}>{rich(u)}</li>)}</ul></div>
        <div className="pbl-box watch"><h4>⚠️ Watch out for</h4><ul>{l.watch.map((u) => <li key={u}>{rich(u)}</li>)}</ul></div>
      </section>

      <Sec icon="⌨️" title="In code">
        {l.bad ? (
          <div className="sxl-codes">
            <div className="sxl-bad"><span className="sxl-tag bad">✘ Before</span><Code code={l.bad} /></div>
            <div className="sxl-good"><span className="sxl-tag good">✔ After</span><Code code={l.code} /></div>
          </div>
        ) : <Code code={l.code} />}
        <p className="pbl-real"><b>🌎 In the real world.</b> {rich(l.real)}</p>
      </Sec>

      <Sec icon="🧠" title="Quick check"><Quiz key={l.id} lesson={l} passed={ctx.done.includes(l.id)} onPass={ctx.markDone} /></Sec>
      <Related items={l.related} onGo={nav.go} />
    </>
  );
}

export default function FullStack() {
  return (
    <Shell
      ep="fullstack" param="t" storeKey="scalelab.fullstack.done" groups={GROUPS}
      eyebrow="🧰 Full-Stack Skills" heading={`${FS_LESSONS.length} skills between “it works on my laptop” and “it works for users”`}
      intro="ORMs, testing and hosting, whatever framework you use. Each lesson has a simulator to break, code and a quick check, and links to the pages that go deeper."
      render={(l, ctx) => <Lesson l={l} ctx={ctx} />}
    />
  );
}
