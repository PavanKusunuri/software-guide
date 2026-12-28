import { useState } from 'react';
import { DIALOGUE } from './sample.js';
import { useNav } from '../nav/NavContext.jsx';
import '../labs/labs.css';

/* A full system-design interview, revealed one answer at a time. */
export default function Sample() {
  const nav = useNav();
  const [n, setN] = useState(1);
  const [open, setOpen] = useState(false);
  const over = open && n === DIALOGUE.length;
  const next = () => { if (open) { setN(n + 1); setOpen(false); } else setOpen(true); };
  return (
    <div>
      <p className="lbi-lead">“Design the leaderboard for a mobile game”, from the first minute to the last. Read the interviewer’s line, <b>answer out loud</b>, then compare. The green notes say why the answer works.</p>
      <div className="lbi-chat">
        {DIALOGUE.slice(0, n).map((d, i) => (
          <div key={d.m} className="lbi-turn">
            <time>{d.m} min</time>
            <div>
              <p className="lbi-i"><small>Interviewer</small>{d.i}</p>
              {i < n - 1 || open ? <div><p className="lbi-c"><small>Candidate</small>{d.c}</p><p className="lbi-n">✍️ {d.n}</p></div> : <p className="lbi-c hidden">Your turn. What would you say?</p>}
            </div>
          </div>
        ))}
      </div>
      <div className="lbi-center">
        {over
          ? <div className="iv-timer-ctl"><button className="btn primary" onClick={() => nav.go('practice', 'mock')}>Now take a timed mock →</button><button className="btn" onClick={() => { setN(1); setOpen(false); }}>↺ From the start</button></div>
          : <div className="iv-timer-ctl"><button className="btn primary" onClick={next}>{open ? 'Next question' : 'Compare my answer'}</button><button className="btn" onClick={() => { setN(DIALOGUE.length); setOpen(true); }}>Show everything</button></div>}
      </div>
    </div>
  );
}
