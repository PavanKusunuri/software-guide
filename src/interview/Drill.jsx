import { useState } from 'react';

/* A short branching scenario: a wrong choice explains itself and lets you try again */
export default function Drill({ drill }) {
  const [turn, setTurn] = useState(0);
  const [tried, setTried] = useState([]); // option indexes picked in this turn
  const [firstTry, setFirstTry] = useState(0);
  const [done, setDone] = useState(false);

  const total = drill.turns.length;
  const t = drill.turns[turn];
  const last = tried.length ? t.o[tried[tried.length - 1]] : null;
  const solved = Boolean(last?.good);

  const pick = (i) => {
    if (t.o[i].good && tried.length === 0) setFirstTry((n) => n + 1);
    setTried([...tried, i]);
  };
  const advance = () => {
    if (turn + 1 === total) { setDone(true); return; }
    setTurn(turn + 1); setTried([]);
  };
  const restart = () => { setTurn(0); setTried([]); setFirstTry(0); setDone(false); };

  if (done) {
    return (
      <div className="pbl-quiz iv-drill">
        <p className="pbl-q">{firstTry} of {total} right on the first try</p>
        <p className="iv-scene">{firstTry === total ? 'Now say the same steps out loud, without the options in front of you.' : 'Run it again, and say why each other option is worse before you choose.'}</p>
        <button className="btn small" onClick={restart}>Practise again</button>
      </div>
    );
  }

  return (
    <div className="pbl-quiz iv-drill">
      <p className="iv-scene"><b>Scene.</b> {drill.intro}</p>
      <p className="iv-count">Step {turn + 1} of {total}</p>
      <p className="pbl-q">{t.s}</p>
      <div className="pbl-opts">
        {t.o.map((o, i) => {
          const used = tried.includes(i);
          return (
            <button key={o.t} className={`pbl-opt ${used ? (o.good ? 'right' : 'wrong') : ''}`} disabled={solved || used} onClick={() => pick(i)}>
              <span>{used ? (o.good ? '✓' : '✗') : 'ABC'[i]}</span>{o.t}
            </button>
          );
        })}
      </div>
      <div aria-live="polite">{last && <p className={`pbl-why ${solved ? 'ok' : 'bad'}`}>{last.w}{!solved && ' Try another option.'}</p>}</div>
      {solved && <button className="btn small iv-next" onClick={advance}>{turn + 1 === total ? 'See result' : 'Next step'}</button>}
    </div>
  );
}
