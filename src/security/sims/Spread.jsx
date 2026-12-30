/* Two simulations of trouble spreading through a graph: stolen permissions and a poisoned package. */
import { useMemo, useRef, useState } from 'react';
import { Demo, Seg, Check, Btn, Stat } from '../../playbook/ui.jsx';
import { useNarrow } from '../../aws/Scene.jsx';
import { prefersReduced, useLoop, useOnScreen } from './live.js';

const HOP = 1.1; // seconds per hop

/** Walks the graph from `start`. Returns when each node and link is reached, and which links were refused. */
function walk(start, links) {
  const at = { [start]: 0 }; const used = []; const queue = [start];
  while (queue.length) {
    const id = queue.shift();
    links.filter((l) => l.a === id).forEach((l) => {
      const t = at[id] + HOP;
      used.push({ ...l, t0: at[id], t1: t });
      if (!l.stop && at[l.b] == null) { at[l.b] = t; queue.push(l.b); }
    });
  }
  return { at, used, end: Math.max(0, ...used.map((u) => u.t1)) };
}

function Graph({ nodes, links, spread, t, onPick, label }) {
  const narrow = useNarrow();
  const V = narrow ? { w: 360, h: 500 } : { w: 660, h: 350 };
  const pos = (n) => (narrow ? [46 + n.v * (V.w - 92), 40 + n.u * (V.h - 100)] : [56 + n.u * (V.w - 112), 40 + n.v * (V.h - 100)]);
  const P = Object.fromEntries(nodes.map((n) => [n.id, pos(n)]));
  const live = t >= 0;
  return (
    <svg className="sm-graph" viewBox={`0 0 ${V.w} ${V.h}`} role="group" aria-label={label}>
      {links.map((l) => <line key={`${l.a}-${l.b}`} x1={P[l.a][0]} y1={P[l.a][1]} x2={P[l.b][0]} y2={P[l.b][1]} className="wire" />)}
      {live && spread.used.map((u) => {
        const k = Math.max(0, Math.min(u.stop ? 0.55 : 1, (t - u.t0) / HOP)); if (!k) return null;
        const [x1, y1] = P[u.a]; const [x2, y2] = P[u.b]; const x = x1 + (x2 - x1) * k; const y = y1 + (y2 - y1) * k;
        return (
          <g key={`${u.a}-${u.b}`}>
            <line x1={x1} y1={y1} x2={x} y2={y} className={`hot ${u.stop ? 'stop' : ''}`} />
            {u.stop && k >= 0.55 ? <g className="aws-packet"><circle cx={x} cy={y} r="10" className="aws-stop" /><path d={`M${x - 4},${y - 4}l8,8M${x + 4},${y - 4}l-8,8`} className="aws-x" /></g> : k < 1 && <circle cx={x} cy={y} r="6" fill="#ff5c6c" />}
          </g>
        );
      })}
      {nodes.map((n) => {
        const bad = live && spread.at[n.id] != null && t >= spread.at[n.id]; const [x, y] = P[n.id];
        const act = onPick && !n.fixed ? () => onPick(n.id) : undefined;
        return (
          <g key={n.id} className={`gn ${bad ? 'bad' : live && t >= spread.end ? 'ok' : ''} ${n.you ? 'you' : ''} ${act ? 'click' : ''}`} transform={`translate(${x},${y})`} onClick={act}
            role={act ? 'button' : undefined} tabIndex={act ? 0 : undefined} aria-label={act ? `Poison ${n.label}` : undefined} onKeyDown={act ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } } : undefined}>
            {bad && <circle r="24" className="pulse-ring ring" />}
            <circle r="24" className="disc" /><text y="8" textAnchor="middle" fontSize="22">{n.icon}</text>
            <text y="41" textAnchor="middle" className="lbl">{n.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

function useSpread(spread, ref) {
  const visible = useOnScreen(ref);
  const [t, setT] = useState(-1);
  useLoop((dt) => setT((v) => Math.min(spread.end + 0.01, v + dt)), t >= 0 && t < spread.end && visible);
  return [t, () => setT(prefersReduced() ? spread.end + 0.01 : 0), () => setT(-1)];
}

/* ───────── 14 · blast radius ───────── */
const SYS = [
  { id: 'thumb', u: 0, v: 0.5, icon: '🖼️', label: 'Thumbnails' },
  { id: 'photos', u: 0.36, v: 0, icon: '📁', label: 'Photos' },
  { id: 'vault', u: 0.36, v: 0.5, icon: '🔐', label: 'Secret vault' },
  { id: 'iam', u: 0.36, v: 1, icon: '👑', label: 'User rights' },
  { id: 'pay', u: 0.7, v: 0.12, icon: '💳', label: 'Payments' },
  { id: 'db', u: 1, v: 0.42, icon: '🗄️', label: 'Customer data' },
  { id: 'back', u: 0.76, v: 1, icon: '💾', label: 'Backups' },
];
const POLICY = {
  least: { l: 'Only photos', links: [{ a: 'thumb', b: 'photos' }, { a: 'thumb', b: 'vault', stop: true }, { a: 'thumb', b: 'iam', stop: true }], say: 'The attacker owns the service and still gets nowhere. They can only touch photos, which the service handled anyway.' },
  extra: { l: '+ one extra: read secrets', links: [{ a: 'thumb', b: 'photos' }, { a: 'thumb', b: 'vault' }, { a: 'thumb', b: 'iam', stop: true }, { a: 'vault', b: 'pay' }, { a: 'vault', b: 'db' }], say: 'One extra right, “read secrets”, was enough. The vault held the database password and the payment key, so the attacker simply used them.' },
  admin: { l: 'Admin', links: [{ a: 'thumb', b: 'photos' }, { a: 'thumb', b: 'vault' }, { a: 'thumb', b: 'iam' }, { a: 'vault', b: 'pay' }, { a: 'vault', b: 'db' }, { a: 'iam', b: 'back' }], say: 'Everything is lost, including the backups you would have needed to recover.' },
};
export function BlastRadius() {
  const ref = useRef(null);
  const [mode, setMode] = useState('extra');
  const p = POLICY[mode];
  const spread = useMemo(() => walk('thumb', p.links), [p]);
  const [t, start, stop] = useSpread(spread, ref);
  const lost = SYS.filter((n) => t >= 0 && spread.at[n.id] != null && t >= spread.at[n.id]).length;
  const over = t >= spread.end;
  return (
    <div ref={ref}>
      <Demo
        stage={<>
          <Graph nodes={SYS} links={p.links} spread={spread} t={t} label="Systems an attacker can reach from the thumbnail service" />
          <p className={`pb-flag ${over && mode !== 'least' ? 'bad' : ''}`} role="status">{t < 0 ? 'The lines show what each stolen system lets you open next. Press the button to take over the thumbnail service.' : over ? p.say : 'The attacker is using each system to open the next one…'}</p>
        </>}
        controls={<>
          <Seg label="Rights of the thumbnail service" value={mode} onChange={(v) => { setMode(v); stop(); }} options={Object.entries(POLICY).map(([v, x]) => ({ v, l: x.l }))} />
          <Btn tone="primary" onClick={start}>🦹 Take over the service</Btn>
          <Btn small onClick={stop} disabled={t < 0}>↻ Reset</Btn>
        </>}
        stats={<>
          <Stat label="Systems lost" value={`${lost} / ${SYS.length}`} tone={lost > 2 ? 'bad' : lost ? 'warn' : ''} />
          <Stat label="Customer data" value={t < 0 ? '—' : spread.at.db != null && t >= spread.at.db ? 'stolen' : over ? 'safe' : 'at risk'} tone={spread.at.db != null && t >= spread.at.db ? 'bad' : over ? 'ok' : ''} />
          <Stat label="Can you recover?" value={!over ? '—' : spread.at.back != null ? 'no backups' : 'yes'} tone={!over ? '' : spread.at.back != null ? 'bad' : 'ok'} />
        </>}
        note="The bug and the attacker are the same in all three runs. Only the rights differ. You cannot prevent every break-in, but you can decide in advance how far one gets."
      />
    </div>
  );
}

/* ───────── 18 · poisoned package ───────── */
const PKG = [
  { id: 'tiny', u: 0, v: 0.5, icon: '📦', label: 'tiny-helper' },
  { id: 'col', u: 0.33, v: 0.05, icon: '🎨', label: 'colours' },
  { id: 'par', u: 0.33, v: 0.5, icon: '🧮', label: 'parser' },
  { id: 'dat', u: 0.33, v: 0.95, icon: '📅', label: 'dates' },
  { id: 'web', u: 0.66, v: 0.25, icon: '📚', label: 'web-framework' },
  { id: 'tst', u: 0.66, v: 0.75, icon: '🧪', label: 'test-tool' },
  { id: 'you', u: 1, v: 0.5, icon: '🖥️', label: 'Your app', you: true, fixed: true },
  { id: 'x1', u: 1, v: 0, icon: '🏪', label: 'A shop', fixed: true },
  { id: 'x2', u: 1, v: 1, icon: '🏥', label: 'A hospital', fixed: true },
];
const DEP = [['tiny', 'col'], ['tiny', 'par'], ['col', 'web'], ['par', 'web'], ['par', 'tst'], ['dat', 'tst'], ['web', 'x1'], ['web', 'you'], ['tst', 'you'], ['tst', 'x2']];
export function SupplyChain() {
  const ref = useRef(null);
  const [start0, setStart0] = useState('tiny');
  const [lock, setLock] = useState(false);
  const [upd, setUpd] = useState(false);
  const [scan, setScan] = useState(false);
  const safe = scan || (lock && !upd);
  const links = useMemo(() => DEP.map(([a, b]) => ({ a, b, stop: b === 'you' && safe })), [safe]);
  const spread = useMemo(() => walk(start0, links), [start0, links]);
  const [t, start, stop] = useSpread(spread, ref);
  const hit = (id) => t >= 0 && spread.at[id] != null && t >= spread.at[id];
  const over = t >= spread.end; const apps = ['you', 'x1', 'x2'];
  const set = (fn) => (v) => { fn(v); stop(); };
  const reached = PKG.filter((n) => hit(n.id)).length;
  return (
    <div ref={ref}>
      <Demo
        stage={<>
          <Graph nodes={PKG} links={links} spread={spread} t={t} onPick={(id) => { setStart0(id); start(); }} label="Packages and the apps that depend on them. Select a package to poison it." />
          <p className={`pb-flag ${hit('you') ? 'bad' : ''}`} role="status">{t < 0 ? 'Each line means “is used by”. Click any package to poison it.'
            : hit('you') ? '💥 The bad code now runs inside your app. You never installed that package yourself.'
              : over ? (scan ? '🛡️ The scanner recognised the bad version and failed the build. Nothing was deployed.' : '🛡️ Your lock file kept the old, good version. The other apps took the update automatically.')
                : 'Every build that asks for “the latest version” now gets the bad one…'}</p>
        </>}
        controls={<>
          <h4 className="pb-h4">Your app</h4>
          <Check label="Lock file + npm ci" checked={lock} onChange={set(setLock)} hint="Exact versions only." />
          <Check label="Someone updates packages today" checked={upd} onChange={set(setUpd)} hint="A lock file does not help then." />
          <Check label="Scanner blocks bad builds" checked={scan} onChange={set(setScan)} hint="Works once the bad version is reported." />
          <Btn tone="primary" onClick={start}>☠️ Poison {PKG.find((n) => n.id === start0).label}</Btn>
          <Btn small onClick={stop} disabled={t < 0}>↻ Reset</Btn>
        </>}
        stats={<>
          <Stat label="Your app" value={t < 0 ? '—' : hit('you') ? 'infected' : over ? 'safe' : '…'} tone={hit('you') ? 'bad' : over ? 'ok' : ''} />
          <Stat label="Apps infected" value={`${apps.filter(hit).length} / 3`} tone={apps.some(hit) ? 'bad' : ''} />
          <Stat label="Nodes reached" value={`${reached} / ${PKG.length}`} />
        </>}
        note="The smallest package is the best target, because everything else is built on top of it. A scanner only knows about problems that someone has already reported, so use it together with a lock file, not instead of one."
      />
    </div>
  );
}
