import { useEffect, useRef, useState } from 'react';
import { DRILL, DRILL_THEMES } from './questions.js';
import { clock, nextQuestion, timing } from './pick.js';

const KEY = 'scalelab.questiondrill';
const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || '{}'); } catch { return {}; } };
const inTheme = (t) => (t === 'all' ? DRILL : DRILL.filter((x) => x.theme === t));

/* Draw a question, answer aloud, rate yourself. Weak answers come back first. Saved only in this browser. */
export default function QuestionDrill() {
  const [log, setLog] = useState(() => read(KEY));
  const [theme, setTheme] = useState('all');
  const [cur, setCur] = useState(() => nextQuestion(DRILL, read(KEY), null));
  const [phase, setPhase] = useState('ready');   // ready | speaking | rate
  const [sec, setSec] = useState(0);
  const start = useRef(0);

  useEffect(() => {
    if (phase !== 'speaking') return undefined;
    const t = setInterval(() => setSec(Math.floor((Date.now() - start.current) / 1000)), 250);
    return () => clearInterval(t);
  }, [phase]);

  const show = (t, l = log) => { setCur(nextQuestion(inTheme(t), l, cur?.q)); setPhase('ready'); setSec(0); };
  const pickTheme = (t) => { setTheme(t); show(t); };
  const begin = () => { start.current = Date.now(); setSec(0); setPhase('speaking'); };
  const rate = (ok) => {
    const next = { ...log, [cur.q]: { ok, at: Date.now() } };
    setLog(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* ignore */ }
    show(theme, next);
  };

  const th = DRILL_THEMES[cur.theme];
  const story = th.story && read('scalelab.storybank')[th.story];
  const headline = story && (story.r || story.a || story.s || '').trim();
  const good = DRILL.filter((x) => log[x.q]?.ok).length;
  const again = DRILL.filter((x) => log[x.q] && !log[x.q].ok).length;

  return (
    <div className="ln-widget cm-drill">
      <div className="ln-pills">
        {[['all', { label: 'All' }], ...Object.entries(DRILL_THEMES)].map(([id, t]) => <button key={id} aria-pressed={theme === id} className={theme === id ? 'on' : ''} onClick={() => pickTheme(id)}>{t.label}</button>)}
      </div>
      <div className="cm-q">
        <small>{th.label}</small>
        <p>{cur.q}</p>
      </div>
      {phase === 'ready' && <div className="cm-row"><button className="btn primary" onClick={begin}>Start speaking</button><button className="btn" onClick={() => show(theme)}>Another question</button></div>}
      {phase === 'speaking' && <div className="cm-row"><b className={`cm-clock ${sec > 150 ? 'bad' : sec >= 60 ? 'ok' : ''}`} role="timer">{clock(sec)}</b><button className="btn primary" onClick={() => setPhase('rate')}>I am done</button><span className="ln-note">Aim for 1:00 to 2:30.</span></div>}
      {phase === 'rate' && <>
        <dl className="cm-after">
          <div><dt>Time</dt><dd>{clock(sec)}. {timing(sec)}</dd></div>
          <div><dt>They wanted to know</dt><dd>{cur.looking}</dd></div>
          <div><dt>They ask next</dt><dd>{cur.next}</dd></div>
          {th.story && <div><dt>Your story bank</dt><dd>{headline ? `“${th.story}”: ${headline.length > 140 ? `${headline.slice(0, 140)}…` : headline}` : `Nothing saved yet for “${th.story}”. Write that story next.`}</dd></div>}
        </dl>
        <div className="cm-row"><button className="btn" onClick={() => rate(false)}>Ask me again soon</button><button className="btn primary" onClick={() => rate(true)}>That went well</button></div>
      </>}
      <p className="ln-note" aria-live="polite">{good} of {DRILL.length} went well, {again} to repeat. Saved only in this browser.</p>
    </div>
  );
}
