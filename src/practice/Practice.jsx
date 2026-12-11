import { useEffect, useState } from 'react';
import Drill from './Drill.jsx';
import Cards from './Cards.jsx';
import Explain from './Explain.jsx';
import Flaw from './Flaw.jsx';
import Mock from './Mock.jsx';
import Canvas from './Canvas.jsx';
import Ai from './Ai.jsx';
import Ready from './Ready.jsx';
import '../learn/learn.css';
import './practice.css';

const TABS = [
  ['ready', '📈', 'Readiness', Ready], ['drill', '❓', 'Question drill', Drill], ['cards', '🃏', 'Flashcards', Cards],
  ['explain', '🗣️', 'Explain it', Explain], ['flaw', '🔍', 'Spot the flaw', Flaw], ['mock', '⏱️', 'Timed mock', Mock],
  ['canvas', '🧩', 'Architecture canvas', Canvas], ['ai', '🤖', 'AI interviewer', Ai],
];

export default function Practice() {
  const read = () => { try { const t = new URLSearchParams(location.search).get('t'); return TABS.some((x) => x[0] === t) ? t : 'ready'; } catch { return 'ready'; } };
  const [tab, setTab] = useState(read);
  const go = (t) => { setTab(t); try { const u = new URL(location.href); u.searchParams.set('ep', 'practice'); u.searchParams.set('t', t); history.replaceState(null, '', u); } catch { /* ignore */ } };
  useEffect(() => { window.scrollTo?.(0, 0); }, []);
  const Body = TABS.find((x) => x[0] === tab)[3];
  return (
    <section className="section px-wrap">
      <header className="px-head"><span className="ln-chip">🏋️ Practice hub</span><h1>Practise like it is the real interview</h1>
        <p>Retrieval beats rereading. Drill questions, review flashcards on a schedule, explain concepts aloud, spot design flaws, run a timed mock and see your readiness.</p></header>
      <div className="ln-pills px-tabs" role="tablist">{TABS.map(([id, icon, label]) => <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => go(id)}>{icon} {label}</button>)}</div>
      <Body key={tab} />
    </section>
  );
}
