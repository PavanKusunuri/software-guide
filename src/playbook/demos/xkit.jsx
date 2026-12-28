import { useState } from 'react';
import { Btn, useTick } from '../ui.jsx';
import './extra.css';

/* step-through player: i = number of steps revealed (0..len) */
export function useSteps(len, ms = 900) {
  const [i, setI] = useState(0);
  const [on, setOn] = useState(false);
  const running = on && i < len;
  useTick(() => setI((v) => Math.min(len, v + 1)), ms, running);
  return {
    i: Math.min(i, len), on: running,
    play: () => { setI(0); setOn(true); },
    next: () => { setOn(false); setI((v) => Math.min(len, v + 1)); },
    reset: () => { setOn(false); setI(0); },
  };
}

export function StepBar({ s, len, label = '▶ Run' }) {
  return (
    <div className="pb-col">
      <Btn tone="primary" onClick={s.play}>{label}</Btn>
      <Btn onClick={s.next} disabled={s.i >= len}>⏭ Step</Btn>
      <Btn onClick={s.reset}>↺ Reset</Btn>
    </div>
  );
}

/* swim-lane script. events: {lane, text, tone} */
export function Script({ lanes, events, i }) {
  return (
    <div className="x-script" style={{ gridTemplateColumns: `repeat(${lanes.length}, minmax(0,1fr))` }}>
      {lanes.map((l) => <b key={l} className="x-lane">{l}</b>)}
      {events.map((e, k) => lanes.map((_, c) => (
        <div key={`${k}-${c}`} className={`x-cell ${c === e.lane ? 'on' : ''} ${k < i ? 'seen' : ''} ${k === i - 1 ? 'cur' : ''} ${e.tone || ''}`}>{c === e.lane ? e.text : ''}</div>
      )))}
    </div>
  );
}

export const KV = ({ items }) => (
  <div className="x-kv">{items.map((it) => <span key={it.k} className={it.tone || ''}>{it.k}: <b>{it.v}</b></span>)}</div>
);

export function Bars({ rows }) {
  const max = Math.max(1e-9, ...rows.map((r) => r.value));
  return (
    <div className="pb-col">
      {rows.map((r) => (
        <div key={r.label} className="x-barrow">
          <span>{r.label}</span>
          <div><div className={`x-bar ${r.tone || ''}`} style={{ width: `${(r.value / max) * 100}%` }} /></div>
          <span>{r.text}</span>
        </div>
      ))}
    </div>
  );
}

export const hash32 = (s) => {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  h ^= h >>> 15; h = Math.imul(h, 2246822507) >>> 0; h ^= h >>> 13;
  return h >>> 0;
};
