/* One stolen password, four ways of storing it. The clock speeds up so that centuries fit into seconds. */
import { useRef, useState } from 'react';
import { Demo, Btn, Stat } from '../../playbook/ui.jsx';
import { fmtDur } from '../util.js';
import { prefersReduced, useLoop, useOnScreen } from './live.js';

const LANES = [
  { id: 'plain', icon: '📄', l: 'Plain text', rate: Infinity },
  { id: 'md5', icon: '🐇', l: 'Fast hash (MD5)', rate: 5e10 },
  { id: 'bcrypt', icon: '🐢', l: 'bcrypt', rate: 1.4e3 },
  { id: 'argon', icon: '🐌', l: 'Argon2id', rate: 5e2 },
];
const WORDS = 'password passwort qwerty letmein welcome admin dragon monkey football baseball iloveyou sunshine princess master shadow superman batman hunter hello secret login summer winter spring autumn january monday chocolate cookie flower ninja starwars pokemon cricket india london google michael jordan jessica daniel ashley'.split(' ');
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's' };
const FROM = -3; const TO = Math.log10(3.156e10); // from a thousandth of a second to 1,000 years

/** How many guesses an attacker needs, using the cheapest method that works. */
function guesses(pw) {
  if (/^(\d)\1*$/.test(pw) || '01234567890'.includes(pw) || '0987654321'.includes(pw)) return { n: 1e3, why: 'It is on every list of common passwords.' };
  const core = pw.toLowerCase().replace(/[^a-z]*$/, ''); const plain = [...core].map((c) => LEET[c] || c).join('');
  if (WORDS.includes(core) || WORDS.includes(plain)) return pw === core ? { n: 1e3, why: 'It is on every list of common passwords.' } : { n: 1e9, why: 'A common word with something added. Attackers try those tricks first.' };
  const words = pw.split(/[- ]/);
  if (words.length >= 3 && words.every((w) => /^[a-z]{3,}$/.test(w))) return { n: 7776 ** words.length / 2, why: `${words.length} random words. We assume the worst: the attacker knows this and has the list of 7,776 words.` };
  const set = (/[a-z]/.test(pw) ? 26 : 0) + (/[A-Z]/.test(pw) ? 26 : 0) + (/\d/.test(pw) ? 10 : 0) + (/[^a-zA-Z\d]/.test(pw) ? 33 : 0);
  return { n: Math.max(1, set ** pw.length / 2), why: `No known word found, so they must try combinations: ${set} possible characters, ${pw.length} places.` };
}
const junk = (n) => Array.from({ length: Math.max(1, n) }, () => 'abcdefghijklmnopqrstuvwxyz0123456789!?#$ABCDEFGHJKLMNP'[Math.floor(Math.random() * 55)]).join('');

export function CrackRace() {
  const ref = useRef(null);
  const visible = useOnScreen(ref);
  const [still] = useState(prefersReduced);
  const [pw, setPw] = useState('Summer2024!');
  const [clock, setClock] = useState(FROM);
  const [running, setRunning] = useState(false);
  const g = guesses(pw || ' ');
  const secs = (l) => (l.rate === Infinity ? 0 : g.n / l.rate);
  const over = clock >= TO || (clock > FROM && LANES.every((l) => secs(l) <= 10 ** clock));
  useLoop((dt) => {
    if (over) { setRunning(false); return; }
    setClock((c) => Math.min(TO, c + dt * 1.6));
  }, running && visible);
  const pick = (v) => { setPw(v); setClock(FROM); setRunning(false); };
  const start = () => { if (still) { setClock(TO); return; } setClock(FROM); setRunning(true); };
  const t = 10 ** clock; const began = clock > FROM;

  return (
    <div ref={ref}>
      <Demo
        stage={<>
          <div className="sx-form one"><label>Password to attack (invent one, do not use a real one)<input value={pw} maxLength={24} onChange={(e) => pick(e.target.value)} spellCheck={false} autoComplete="off" /></label></div>
          <div className="pb-row">{['sunshine', 'Summer2024!', 'kq7xvm2p', 'T7#qLw9!xZ', 'tulip-orbit-canoe-frost'].map((v) => <Btn key={v} small tone={v === pw ? 'primary' : ''} onClick={() => pick(v)}>{v}</Btn>)}</div>
          <div className="sm-clock"><span>⏱️ Time passed for the attacker</span><b>{!began ? '0 seconds' : clock >= TO ? '1,000 years' : t < 1 ? `${Math.round(t * 1000)} ms` : fmtDur(t)}</b></div>
          <div className="sm-lanes">
            {LANES.map((l) => {
              const need = secs(l); const open = began && t >= need;
              const pct = !began ? 0 : open ? 100 : Math.min(97, ((clock - FROM) / (Math.max(FROM + 0.01, Math.log10(need)) - FROM)) * 100);
              return (
                <div key={l.id} className={open ? 'open' : clock >= TO ? 'held' : ''}>
                  <span className="who">{l.icon} {l.l}</span>
                  <code>{open ? pw || '(empty)' : running ? junk(Math.min(pw.length, 14)) : '•'.repeat(Math.min(pw.length, 14))}</code>
                  <span className="end">{open ? `🔓 ${l.rate === Infinity ? 'already readable' : need < 1 ? 'under a second' : fmtDur(need)}` : clock >= TO ? '🔒 still safe' : '🔒'}</span>
                  <i style={{ width: `${pct}%` }} />
                </div>
              );
            })}
          </div>
          <p className="pb-flag">{g.why} <b>About {g.n >= 1e6 ? g.n.toExponential(0).replace('e+', ' × 10^') : g.n.toLocaleString('en-US')} guesses.</b></p>
        </>}
        controls={<>
          <Btn tone="primary" onClick={start} disabled={running || !pw}>{over ? '↻ Race again' : '🏁 Start the race'}</Btn>
          <p className="pb-dim small">The clock speeds up as it runs: milliseconds, then days, then centuries.</p>
          <p className="pb-dim small">Real cracking is all or nothing. Films show letters locking in one at a time, but a hash never tells you that you are close.</p>
        </>}
        stats={LANES.slice(1).map((l) => <Stat key={l.id} label={l.l} value={secs(l) < 1 ? 'under 1 s' : fmtDur(secs(l))} tone={secs(l) < 86400 * 30 ? 'bad' : secs(l) < 3.156e8 ? 'warn' : 'ok'} />)}
        note="Everything stays in your browser. Two lessons in one race. Slow hashing turns hours into centuries for a decent password, but it cannot save a bad one. And Summer2024! only looks complicated: four random words last far longer. The speeds are rough figures for eight modern graphics cards."
      />
    </div>
  );
}
