import { useMemo } from 'react';
import Shell from '../learn/Shell.jsx';
import { Sec, Bullets, Table, Followups, Callout, Related, rich } from '../learn/parts.jsx';
import { Quiz, Code } from '../playbook/kit.jsx';
import { useNav } from '../nav/NavContext.jsx';
import { WIDGETS } from './widgets.jsx';
import PlainWords from '../basics/PlainWords.jsx';
import CS_WORDS from '../basics/plain/cs.js';

const WORDS = { cs: CS_WORDS };

/* Generic, data-driven lesson page used by Behavioral, Core CS, Frontend, Career and Foundations,
   and by the method lessons of Machine Coding.
   Lesson shape: { id, cat, icon, title, tagline, level, minutes, intro, points[{t,d}], table?{head,rows},
   example?{title,text|code{lang,src}}, widget?, terms[[term,def]], mistakes[], followups[{q,hint}], quiz, sources?[[label,url]], related[[ep,id,label]] } */
export function Lesson({ l, ctx }) {
  const nav = useNav();
  const Widget = l.widget && WIDGETS[l.widget];
  return (
    <>
      <section className="pbl-callout">
        <b>{l.icon} In one line</b>
        <p>{rich(l.intro)}</p>
        <div className="ln-meta">{l.level && <span className="ln-chip">{l.level}</span>}{l.minutes && <span className="ln-chip">~{l.minutes} min</span>}</div>
      </section>

      <Sec icon="💡" title="Key ideas">
        <div className="ln-cols">{l.points.map((p) => <div className="ln-card" key={p.t}><h4>{p.t}</h4><p>{rich(p.d)}</p></div>)}</div>
      </Sec>

      {l.table && <Sec icon="📊" title={l.table.title || 'At a glance'}><Table head={l.table.head} rows={l.table.rows} /></Sec>}

      {l.example && (
        <Sec icon={l.example.code ? '⌨️' : '🗣️'} title={l.example.title}>
          {l.example.code ? <Code code={{ title: l.example.code.title || l.example.title, lang: l.example.code.lang || 'javascript', src: l.example.code.src }} /> : null}
          {l.example.text && <div className="ln-sample">{l.example.text.split('\n\n').map((t, i) => <p key={i}>{rich(t)}</p>)}</div>}
        </Sec>
      )}

      {Widget && <Sec icon="🧰" title={l.widgetTitle || 'Try it'}><Widget lesson={l} /></Sec>}

      {l.terms?.length > 0 && (
        <Sec icon="📖" title="Vocabulary">
          <dl className="ln-terms">{l.terms.map(([t, d, more]) => <div key={t}><dt>{t}</dt><dd>{rich(d)}{more && <p>{rich(more)}</p>}</dd></div>)}</dl>
        </Sec>
      )}

      <Sec icon="🔁" title="Follow-up questions">
        <Followups items={l.followups} />
        {l.mistakes?.length > 0 && <><div style={{ height: 12 }} /><Callout tone="warn" title="Common mistakes"><Bullets items={l.mistakes} className="tight" /></Callout></>}
      </Sec>

      <Sec icon="🧠" title="Quick check"><Quiz key={l.id} lesson={l} passed={ctx.done.includes(l.id)} onPass={ctx.markDone} /></Sec>
      {l.sources?.length > 0 && <div className="ln-sources"><b>Sources</b><ul>{l.sources.map(([label, url]) => <li key={url}><a href={url} target="_blank" rel="noreferrer noopener">{label} ↗</a></li>)}</ul></div>}
      {l.related?.length > 0 && <Related items={l.related} onGo={nav.go} />}
    </>
  );
}

export default function LessonSection({ def }) {
  const groups = useMemo(() => {
    const numbered = def.lessons.map((l, i) => ({ ...l, n: i + 1 }));
    return def.groups.map((g) => ({ ...g, items: numbered.filter((l) => l.cat === g.id) })).filter((g) => g.items.length);
  }, [def]);
  return (
    <Shell
      ep={def.id} param={def.param} storeKey={`scalelab.${def.id}.done`} groups={groups}
      eyebrow={def.eyebrow} heading={def.heading.replace('{n}', def.lessons.length)} intro={def.intro}
      render={(l, ctx) => <><PlainWords entry={WORDS[def.id]?.[l.id]} /><Lesson l={l} ctx={ctx} /></>}
    />
  );
}
