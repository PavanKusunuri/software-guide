import { useState } from 'react';

const rate = (v, good, poor) => (v <= good ? 'good' : v <= poor ? 'ni' : 'poor');
const LABEL = { good: 'Good', ni: 'Needs improvement', poor: 'Poor' };

/* ---- Rendering: compare strategies on an illustrative timeline ---- */
const STRATS = {
  CSR: { ttfb: 10, fcp: 70, tti: 85, note: 'Tiny HTML arrives fast but the screen stays blank until JS downloads and runs.' },
  SSR: { ttfb: 35, fcp: 45, tti: 85, note: 'Server work delays the first byte, but content is visible early. Hydration delays interactivity.' },
  SSG: { ttfb: 8, fcp: 20, tti: 60, note: 'Prebuilt HTML from a CDN: fastest first paint. Interactive after hydration.' },
  Streaming: { ttfb: 12, fcp: 25, tti: 75, note: 'Shell flushes immediately and slow parts stream in as they resolve.' },
  Islands: { ttfb: 8, fcp: 20, tti: 35, note: 'Static HTML with small hydrated islands: least JavaScript, fastest interactivity.' },
};
export function RenderingDemo() {
  const [k, setK] = useState('SSR');
  const s = STRATS[k];
  const Row = ({ label, v, c }) => (
    <div className="fe-bar"><span>{label}</span><div><i style={{ width: `${v}%`, background: c }} /></div></div>
  );
  return (
    <div className="fe-demo">
      <h4>🎛️ Rendering strategy timeline <small>illustrative, not measured</small></h4>
      <div className="fe-tabs">{Object.keys(STRATS).map((x) => <button key={x} className={x === k ? 'on' : ''} onClick={() => setK(x)}>{x}</button>)}</div>
      <Row label="First byte (TTFB)" v={s.ttfb} c="#4cc9f0" />
      <Row label="Content visible (FCP)" v={s.fcp} c="#3ddc84" />
      <Row label="Interactive (TTI)" v={s.tti} c="#ffc857" />
      <p className="fe-note">{s.note} <em>Shorter bar = sooner.</em></p>
    </div>
  );
}

/* ---- Performance: Core Web Vitals classifier ---- */
export function PerformanceDemo() {
  const [lcp, setLcp] = useState(2.2); const [inp, setInp] = useState(180); const [cls, setCls] = useState(0.08);
  const rows = [
    ['LCP', lcp, setLcp, 0.5, 8, 0.1, 's', rate(lcp, 2.5, 4), 'Good ≤ 2.5 s · Poor > 4 s'],
    ['INP', inp, setInp, 50, 800, 10, 'ms', rate(inp, 200, 500), 'Good ≤ 200 ms · Poor > 500 ms'],
    ['CLS', cls, setCls, 0, 0.5, 0.01, '', rate(cls, 0.1, 0.25), 'Good ≤ 0.1 · Poor > 0.25'],
  ];
  const all = rows.map((r) => r[7]);
  const pass = all.every((x) => x === 'good');
  return (
    <div className="fe-demo">
      <h4>📏 Core Web Vitals checker</h4>
      {rows.map(([n, v, set, mn, mx, st, u, r, hint]) => (
        <label key={n} className="fe-slider">
          <span><b>{n}</b> {n === 'CLS' ? v.toFixed(2) : v}{u}</span>
          <input type="range" min={mn} max={mx} step={st} value={v} onChange={(e) => set(+e.target.value)} aria-label={n} />
          <em className={`fe-pill ${r}`}>{LABEL[r]}</em><small>{hint}</small>
        </label>
      ))}
      <p className="fe-note">{pass ? '✅ Passes Core Web Vitals (all three good at p75).' : '⚠️ Does not pass yet: fix the metrics marked red or amber.'}</p>
    </div>
  );
}

/* ---- State: store chooser ---- */
export function StateDemo() {
  const [a, setA] = useState({ server: true, shared: false, complex: false, team: false });
  const t = (k) => setA({ ...a, [k]: !a[k] });
  const recs = [];
  if (a.server) recs.push(['TanStack Query / SWR', 'for data that lives on the server: caching, refetch, invalidation.']);
  recs.push(['URL search params', 'for filters, pages and tabs so views are shareable.']);
  if (a.shared && !a.complex) recs.push(['Zustand or Context', 'for light shared UI state (theme, sidebar, cart).']);
  if (a.complex || (a.shared && a.team)) recs.push(['Redux Toolkit', 'for large, traceable, team-wide state with devtools.']);
  if (a.complex) recs.push(['XState / state machine', 'for multi-step flows with strict transitions (checkout, wizard).']);
  if (!a.shared && !a.complex) recs.push(['useState / useReducer', 'local component state is enough for the rest.']);
  const Q = ({ k, children }) => <label className="fe-check"><input type="checkbox" checked={a[k]} onChange={() => t(k)} />{children}</label>;
  return (
    <div className="fe-demo">
      <h4>🧭 Which store should I use?</h4>
      <Q k="server">Most of my data comes from an API</Q>
      <Q k="shared">Distant components share client-only state</Q>
      <Q k="complex">I have intricate flows or many cross-cutting updates</Q>
      <Q k="team">Many developers work on the same state</Q>
      <ul className="fe-recs">{recs.map(([n, d]) => <li key={n}><b>{n}</b> {d}</li>)}</ul>
    </div>
  );
}

/* ---- Networking: retry with exponential backoff + jitter ---- */
export function NetworkingDemo() {
  const [base, setBase] = useState(500); const [n, setN] = useState(5); const [cap, setCap] = useState(8000);
  const [seed, setSeed] = useState(1);
  const rnd = (i) => { const x = Math.sin(seed * 97 + i * 13.37) * 10000; return x - Math.floor(x); };
  const rows = Array.from({ length: n }, (_, i) => { const exp = Math.min(cap, base * 2 ** i); return { i: i + 1, exp, jit: Math.round(rnd(i) * exp) }; });
  const total = rows.reduce((s, r) => s + r.jit, 0);
  return (
    <div className="fe-demo">
      <h4>🔁 Retry backoff with “full jitter”</h4>
      <label className="fe-slider"><span><b>Base</b> {base} ms</span><input type="range" min={100} max={2000} step={100} value={base} onChange={(e) => setBase(+e.target.value)} aria-label="Base delay" /></label>
      <label className="fe-slider"><span><b>Attempts</b> {n}</span><input type="range" min={2} max={8} value={n} onChange={(e) => setN(+e.target.value)} aria-label="Attempts" /></label>
      <label className="fe-slider"><span><b>Cap</b> {cap / 1000} s</span><input type="range" min={2000} max={30000} step={1000} value={cap} onChange={(e) => setCap(+e.target.value)} aria-label="Cap" /></label>
      {rows.map((r) => (
        <div className="fe-bar" key={r.i}><span>Retry {r.i}</span><div><i style={{ width: `${(r.exp / cap) * 100}%`, background: '#3ddc8433' }} /><i className="j" style={{ width: `${(r.jit / cap) * 100}%`, background: '#3ddc84' }} /></div><small>{r.jit} ms</small></div>
      ))}
      <p className="fe-note">Faint bar = max wait (base × 2ⁿ, capped). Solid bar = random wait actually chosen. Jitter stops thousands of clients retrying at the same instant. Total wait ≈ <b>{(total / 1000).toFixed(1)} s</b>. <button className="fe-link" onClick={() => setSeed(seed + 1)}>Re-roll</button></p>
    </div>
  );
}

/* ---- Accessibility: WCAG contrast checker ---- */
const lum = (hex) => {
  const h = hex.replace('#', ''); const v = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const [r, g, b] = v.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
export function A11yDemo() {
  const [fg, setFg] = useState('#767676'); const [bg, setBg] = useState('#ffffff');
  const r = contrast(fg, bg);
  const ok = (min) => (r >= min ? '✅' : '❌');
  return (
    <div className="fe-demo">
      <h4>🎨 WCAG contrast checker</h4>
      <div className="fe-colors">
        <label>Text <input type="color" value={fg} onChange={(e) => setFg(e.target.value)} /></label>
        <label>Background <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} /></label>
      </div>
      <div className="fe-sample" style={{ color: fg, background: bg }}><b>Sample heading</b> and regular body text.</div>
      <p className="fe-ratio">{r.toFixed(2)} : 1</p>
      <ul className="fe-recs">
        <li>{ok(4.5)} AA normal text (4.5:1)</li><li>{ok(3)} AA large text &amp; UI components (3:1)</li>
        <li>{ok(7)} AAA normal text (7:1)</li>
      </ul>
    </div>
  );
}

export const DEMOS = { rendering: RenderingDemo, performance: PerformanceDemo, state: StateDemo, networking: NetworkingDemo, a11y: A11yDemo };
