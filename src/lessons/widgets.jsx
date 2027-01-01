import { SubnetLab, ThreadPoolLab } from './csMore/labs.jsx';
import QuestionDrill from './behavioralMore/QuestionDrill.jsx';
import { useState } from 'react';
import { RaceDemo, DeadlockDemo } from '../labs/csA.jsx';
import { LsmDemo } from '../labs/csB.jsx';
import { GAP_WIDGETS } from './gapFill/labs.jsx';
import { MemoryLab, SchedulingLab } from '../labs/csTabs.jsx';
import { storyChecks } from './storyChecks.js';
import { IsolationLab, NPlusOneLab, RoundTripLab, StarCoach, RerenderLab, FlexboxLab } from './labs.jsx';

/* Interactive helpers that individual lessons can embed via `widget: '<name>'`. */

const KEY = 'scalelab.storybank';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };

const PARTS = [['s', 'Situation', 'Where and when? Two sentences of context, no more.'], ['t', 'Task', 'What was your responsibility or the goal?'], ['a', 'Action', 'What did YOU do? Use "I", name the decisions and trade-offs.'], ['r', 'Result', 'Numbers if possible. What changed? What did you learn?']];
const THEMES = ['Conflict with a teammate', 'Failure or mistake', 'Technical disagreement', 'Leading without authority', 'Tight deadline', 'Ambiguous requirements', 'Biggest impact', 'Mentoring someone'];

/* Story bank: write each story once, reuse it for many questions. Saved only in this browser. */
export function StoryBank() {
  const [data, setData] = useState(load);
  const [theme, setTheme] = useState(THEMES[0]);
  const cur = data[theme] || {};
  const set = (k, v) => {
    const next = { ...data, [theme]: { ...cur, [k]: v } };
    setData(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* ignore */ }
  };
  const words = PARTS.reduce((n, [k]) => n + (cur[k] || '').trim().split(/\s+/).filter(Boolean).length, 0);
  const checks = storyChecks(cur);
  const filled = THEMES.filter((t) => Object.values(data[t] || {}).join('').trim().length > 40).length;
  return (
    <div className="ln-widget">
      <p className="ln-note">Write a real story per theme. {filled}/{THEMES.length} themes have a draft. Saved in this browser only.</p>
      <div className="ln-pills" role="tablist">{THEMES.map((t) => <button key={t} role="tab" aria-selected={t === theme} className={t === theme ? 'on' : ''} onClick={() => setTheme(t)}>{t}</button>)}</div>
      {PARTS.map(([k, label, hint]) => (
        <label key={k} className="ln-field"><b>{label}</b> <small>{hint}</small>
          <textarea rows={3} value={cur[k] || ''} onChange={(e) => set(k, e.target.value)} />
        </label>
      ))}
      <p className="ln-note">{words} words. A spoken answer should land around 150 to 250 words (about 2 minutes). {words > 300 ? 'This is long: cut Situation and Task first.' : ''}</p>
      {words > 30 && <div className="pr-flags" aria-live="polite">{checks.map((c) => <span key={c.t} className={c.ok ? 'ok' : 'bad'}>{c.ok ? '✓' : '✗'} {c.t}{c.ok ? '' : `. ${c.fix}`}</span>)}</div>}
    </div>
  );
}

/* Probability of a false positive in a Bloom filter, and size helper. */
export function BloomCalc() {
  const [n, setN] = useState(1000000);
  const [p, setP] = useState(1);
  const rate = p / 100;
  const m = Math.ceil((-n * Math.log(rate)) / (Math.LN2 ** 2));
  const k = Math.max(1, Math.round((m / n) * Math.LN2));
  const mb = (m / 8 / 1024 / 1024).toFixed(2);
  return (
    <div className="ln-widget">
      <label className="ln-field"><b>Items to store (n)</b><input type="number" min="1" value={n} onChange={(e) => setN(Math.max(1, Number(e.target.value) || 1))} /></label>
      <label className="ln-field"><b>Acceptable false-positive rate: {p}%</b><input type="range" min="0.01" max="10" step="0.01" value={p} onChange={(e) => setP(Number(e.target.value))} /></label>
      <p className="ln-note">Needs about <b>{mb} MB</b> ({m.toLocaleString()} bits) and <b>{k}</b> hash functions. A plain set of the same items would take far more (a 36-char id is ~36 bytes, so {(n * 36 / 1024 / 1024).toFixed(1)} MB).</p>
    </div>
  );
}

/* Count-min sketch demo with a tiny stream. */
export function CountMin() {
  const [w, setW] = useState(8);
  const stream = 'apple banana apple cherry apple banana date eggplant fig grape apple banana cherry'.split(' ');
  const d = 3;
  const hash = (s, seed) => { let h = 2166136261 ^ seed; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) % w; };
  const table = Array.from({ length: d }, () => Array(w).fill(0));
  const truth = {};
  stream.forEach((s) => { truth[s] = (truth[s] || 0) + 1; for (let r = 0; r < d; r++) table[r][hash(s, r * 7919)]++; });
  const est = (s) => Math.min(...table.map((row, r) => row[hash(s, r * 7919)]));
  return (
    <div className="ln-widget">
      <label className="ln-field"><b>Counters per row (width): {w}</b><input type="range" min="3" max="40" value={w} onChange={(e) => setW(Number(e.target.value))} /></label>
      <div className="ln-tablewrap"><table className="ln-table"><thead><tr><th>Item</th><th>True count</th><th>Estimate</th><th>Error</th></tr></thead>
        <tbody>{Object.keys(truth).map((s) => <tr key={s}><td>{s}</td><td>{truth[s]}</td><td>{est(s)}</td><td>{est(s) - truth[s] > 0 ? `+${est(s) - truth[s]}` : '0'}</td></tr>)}</tbody></table></div>
      <p className="ln-note">Estimates are never too low, only too high. A wider table means fewer collisions and smaller errors. Total memory is just {d}×{w} counters regardless of how many distinct items arrive.</p>
    </div>
  );
}

export const WIDGETS = { ...GAP_WIDGETS, storybank: StoryBank, bloom: BloomCalc, countmin: CountMin, isolation: IsolationLab, nplus1: NPlusOneLab, roundtrips: RoundTripLab, starcoach: StarCoach, rerender: RerenderLab, flexbox: FlexboxLab, race: RaceDemo, deadlock: DeadlockDemo, lsm: LsmDemo, memory: MemoryLab, scheduling: SchedulingLab, subnet: SubnetLab, threadpool: ThreadPoolLab, questiondrill: QuestionDrill };
