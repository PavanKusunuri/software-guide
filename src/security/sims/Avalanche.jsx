/* 256 lights = the 256 bits of a real SHA-256 hash. Change one letter and about half of them flip. */
import { useMemo, useRef, useState } from 'react';
import { Demo, Btn, Stat, useTick } from '../../playbook/ui.jsx';
import { sha256Bytes, utf8, toHex } from '../util.js';
import { prefersReduced, useOnScreen } from './live.js';

const bits = (s) => [...sha256Bytes(utf8(s))].flatMap((b) => Array.from({ length: 8 }, (_, i) => (b >> (7 - i)) & 1));
const ABC = 'abcdefghijklmnopqrstuvwxyz';

export function Avalanche() {
  const ref = useRef(null);
  const visible = useOnScreen(ref);
  const [st, setSt] = useState({ text: 'I owe you $100', prev: null, n: 0, past: [] });
  const [auto, setAuto] = useState(() => !prefersReduced());
  const now = useMemo(() => bits(st.text), [st.text]);
  const before = useMemo(() => (st.prev == null ? now : bits(st.prev)), [st.prev, now]);
  const flips = now.reduce((n, b, i) => n + (b !== before[i] ? 1 : 0), 0);
  const change = (text) => setSt((o) => {
    if (text === o.text) return o;
    const x = bits(o.text); const y = bits(text);
    return { text, prev: o.text, n: o.n + 1, past: [...o.past, y.filter((b, i) => b !== x[i]).length].slice(-24) };
  });
  const nudge = () => {
    const t = st.text.trim() ? st.text : 'a';
    const spots = [...t].flatMap((c, k) => (c === ' ' ? [] : [k])); const i = spots[Math.floor(Math.random() * spots.length)];
    const pool = [.../\d/.test(t[i]) ? '0123456789' : ABC].filter((c) => c !== t[i]);
    change(t.slice(0, i) + pool[Math.floor(Math.random() * pool.length)] + t.slice(i + 1));
  };
  useTick(nudge, 1500, auto && visible);

  return (
    <div ref={ref}>
      <Demo
        stage={<>
          <div className="sx-form one"><label>Your text<input value={st.text} maxLength={60} onChange={(e) => { setAuto(false); change(e.target.value); }} spellCheck={false} /></label></div>
          <div className="sm-hash">
            <svg viewBox="0 0 320 320" role="img" aria-label={`SHA-256 as 256 lights. ${flips} of 256 changed.`}>
              {now.map((b, i) => <rect key={i} x={(i % 16) * 20 + 2} y={Math.floor(i / 16) * 20 + 2} width="16" height="16" rx="4" className={b ? 'one' : 'zero'} />)}
              <g key={st.n}>{now.map((b, i) => (b !== before[i] ? <rect key={i} x={(i % 16) * 20 + 2} y={Math.floor(i / 16) * 20 + 2} width="16" height="16" rx="4" className="flip" /> : null))}</g>
            </svg>
            <div>
              <small>Before</small><code>{st.prev == null ? '—' : st.prev || '(empty)'}</code>
              <small>After</small><code>{st.text || '(empty)'}</code>
              <small>Hash</small><code>{toHex(sha256Bytes(utf8(st.text))).slice(0, 32)}…</code>
              <small>Lights changed, last {st.past.length || 24} edits</small>
              <div className="sm-bars" aria-hidden="true"><em />{st.past.map((v, i) => <i key={i} style={{ height: `${(v / 256) * 100}%` }} />)}</div>
            </div>
          </div>
        </>}
        controls={<>
          <Btn tone="primary" onClick={() => { setAuto(false); nudge(); }}>🎲 Change one letter</Btn>
          <Btn small onClick={() => setAuto((v) => !v)}>{auto ? '⏸ Stop auto' : '▶ Change one every 1.5 s'}</Btn>
          <p className="pb-dim small">The dashed line is 128, exactly half. Every edit lands close to it, however small the change.</p>
        </>}
        stats={<>
          <Stat label="Lights that changed" value={`${flips} / 256`} sub={`${Math.round((flips / 256) * 100)}% of the hash`} />
          <Stat label="Hash size" value="256 bits" sub="for one letter or a whole film" />
          <Stat label="Way back to the text" value="none" tone="ok" />
        </>}
        note="If similar texts gave similar hashes, an attacker could play “warmer, colder” until they reached your text. The hash gives no such hints: one letter off looks exactly as wrong as everything off."
      />
    </div>
  );
}
