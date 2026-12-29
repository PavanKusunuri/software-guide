import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { emptyState, script, run, makeRemoteFrom, teammatePush, status, headId, treeOf, ancestors, aheadBehind } from './engine.js';

const LANES = ['#4cc9f0', '#b57bff', '#f5c542', '#3ddc84', '#ff7a59', '#ff6fb1'];
const DX = 68; const DY = 60; const PADX = 44;

/* ------------------------------------------------------------------ layout */
function layout(st, refs, ghostIds = []) {
  const ids = new Set();
  refs.forEach((r) => ancestors(st, r.id).forEach((i) => ids.add(i)));
  const dm = {};
  const d = (id) => { if (dm[id] != null) return dm[id]; const ps = st.commits[id].parents.filter((p) => st.commits[p]); return (dm[id] = ps.length ? 1 + Math.max(...ps.map(d)) : 0); };
  const lane = {}; const laneOf = {}; let next = 0;
  const branches = refs.filter((r) => r.kind === 'branch').sort((a, b) => (['main', 'master'].includes(b.name) ? 1 : 0) - (['main', 'master'].includes(a.name) ? 1 : 0));
  const walk = (id, l) => { while (id && lane[id] == null && st.commits[id]) { lane[id] = l; id = st.commits[id].parents[0]; } };
  branches.forEach((r) => { laneOf[r.name] = next++; });
  branches.forEach((r) => walk(r.id, laneOf[r.name]));
  refs.filter((r) => r.kind === 'rt').forEach((r) => { const base = r.name.split('/').slice(1).join('/'); if (laneOf[base] == null) laneOf[base] = next++; walk(r.id, laneOf[base]); });
  refs.filter((r) => r.kind === 'detached').forEach((r) => walk(r.id, next++));
  [...ids].sort((a, b) => d(b) - d(a)).forEach((id) => { if (lane[id] == null) { const kid = [...ids].find((k) => lane[k] != null && st.commits[k].parents.includes(id)); lane[id] = kid != null ? lane[kid] : 0; } });
  // resolve collisions & compact
  const occ = new Set(); let max = Math.max(-1, ...Object.values(lane));
  [...ids].sort((a, b) => d(a) - d(b)).forEach((id) => { let k = `${d(id)}:${lane[id]}`; if (occ.has(k)) { lane[id] = ++max; k = `${d(id)}:${lane[id]}`; } occ.add(k); });
  const used = [...new Set(Object.values(lane))].sort((a, b) => a - b); const remap = Object.fromEntries(used.map((l, i) => [l, i]));
  const nodes = [...ids].map((id) => ({ id, depth: d(id), lane: remap[lane[id]], ghost: false }));
  let gl = used.length; const gocc = new Set();
  [...new Set(ghostIds)].filter((g) => !ids.has(g) && st.commits[g]).sort((a, b) => d(a) - d(b)).forEach((g) => { let l = gl; while (gocc.has(`${d(g)}:${l}`)) l++; gocc.add(`${d(g)}:${l}`); nodes.push({ id: g, depth: d(g), lane: l, ghost: true }); });
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const labelsBy = {};
  refs.forEach((r) => { if (byId[r.id]) (labelsBy[r.id] ||= []).push(r); });
  const order = { tag: 0, rt: 1, branch: 2, head: 3 };
  Object.values(labelsBy).forEach((a) => a.sort((x, y) => order[x.kind] - order[y.kind]));
  const maxStack = Math.max(1, ...Object.values(labelsBy).map((a) => a.length));
  const top = 18 + maxStack * 22;
  nodes.forEach((n) => { n.x = PADX + n.depth * DX; n.y = top + n.lane * DY; });
  const edges = [];
  nodes.forEach((n) => st.commits[n.id].parents.forEach((p, i) => { if (byId[p]) edges.push({ id: `${n.id}>${p}`, a: n, b: byId[p], second: i > 0, ghost: n.ghost }); }));
  const W = PADX * 2 + (Math.max(0, ...nodes.map((n) => n.depth)) + 1) * DX; const H = top + (Math.max(0, ...nodes.map((n) => n.lane)) + 1) * DY + 6;
  return { nodes, edges, labelsBy, W, H };
}
const pillW = (t) => Math.max(30, t.length * 6.6 + 16);
const edgePath = (e) => {
  const { a, b } = e; const mx = (a.x + b.x) / 2;
  return a.y === b.y ? `M ${a.x} ${a.y} L ${b.x} ${b.y}` : `M ${a.x} ${a.y} C ${mx} ${a.y}, ${mx} ${b.y}, ${b.x} ${b.y}`;
};

function Graph({ st, refs, ghosts, sel, onSel, empty }) {
  const L = useMemo(() => layout(st, refs, ghosts), [st, refs, ghosts]);
  const box = useRef(null);
  useEffect(() => { if (box.current) box.current.scrollTo({ left: box.current.scrollWidth, behavior: 'smooth' }); }, [L.W]);
  if (!L.nodes.length) return <div className="gl-empty">{empty}</div>;
  return (
    <div className="gl-graph" ref={box}>
      <svg width={Math.max(L.W, 320)} height={L.H} role="img" aria-label="Commit graph">
        <AnimatePresence>
          {L.edges.map((e) => (
            <motion.path key={e.id} fill="none" stroke={e.second ? '#b57bff' : '#6b7794'} strokeWidth="3" strokeLinecap="round" strokeDasharray={e.ghost ? '4 5' : e.second ? '1 0' : '0'}
              initial={{ opacity: 0, d: edgePath(e) }} animate={{ opacity: e.ghost ? 0.3 : 0.85, d: edgePath(e) }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }} />
          ))}
        </AnimatePresence>
        <AnimatePresence>
          {L.nodes.map((n) => {
            const c = st.commits[n.id]; const col = LANES[n.lane % LANES.length];
            return (
              <motion.g key={n.id} initial={{ x: n.x, y: n.y, scale: 0, opacity: 0 }} animate={{ x: n.x, y: n.y, scale: 1, opacity: n.ghost ? 0.38 : 1 }} exit={{ scale: 0, opacity: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 22 }} style={{ cursor: 'pointer' }} onClick={() => onSel?.(n.id)}>
                <title>{`${n.id} — ${c.msg}${n.ghost ? ' (orphaned: no branch points here, still in reflog)' : ''}`}</title>
                {c.parents.length > 1 && <circle r="21" fill="none" stroke={col} strokeWidth="2" strokeOpacity=".5" />}
                <circle r="16" fill={n.ghost ? 'transparent' : col} stroke={sel === n.id ? '#fff' : col} strokeWidth={sel === n.id ? 3 : 2} strokeDasharray={n.ghost ? '4 3' : '0'} />
                <text y="3.5" textAnchor="middle" fontSize="9.5" fontWeight="700" fontFamily="ui-monospace,Menlo,monospace" fill={n.ghost ? col : '#0a0c16'}>{n.id.slice(0, 4)}</text>
                <text y="34" textAnchor="middle" fontSize="10.5" fill="#aeb7cb">{c.msg.length > 11 ? `${c.msg.slice(0, 10)}…` : c.msg}</text>
              </motion.g>
            );
          })}
        </AnimatePresence>
        <AnimatePresence>
          {Object.entries(L.labelsBy).flatMap(([id, arr]) => {
            const n = L.nodes.find((x) => x.id === id);
            return arr.map((r, i) => {
              const key = `${r.kind}:${r.name}`; const w = pillW(r.name); const x = n.x - w / 2; const y = n.y - 28 - (arr.length - 1 - i) * 0 - i * 22;
              const cls = r.kind === 'head' ? '#ffffff' : r.kind === 'rt' ? '#7aa2ff' : r.kind === 'tag' ? '#f5c542' : r.current ? '#3ddc84' : '#ff7a59';
              return (
                <motion.g key={key} initial={{ x, y: y - 14, opacity: 0 }} animate={{ x, y, opacity: 1 }} exit={{ opacity: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 24 }}>
                  <rect width={w} height="18" rx="9" fill={r.kind === 'head' ? '#ffffff' : 'rgba(10,12,22,.9)'} stroke={cls} strokeWidth="1.6" />
                  <text x={w / 2} y="12.5" textAnchor="middle" fontSize="10.5" fontWeight="700" fontFamily="ui-monospace,Menlo,monospace" fill={r.kind === 'head' ? '#0a0c16' : cls}>{r.name}</text>
                </motion.g>
              );
            });
          })}
        </AnimatePresence>
      </svg>
    </div>
  );
}

function refsOf(st, withRemote = true) {
  const refs = Object.entries(st.branches).map(([name, id]) => ({ name, id, kind: 'branch', current: !st.head.detached && st.head.branch === name }));
  const hid = headId(st);
  if (hid) refs.push({ name: 'HEAD', id: hid, kind: 'head' });
  if (st.head.detached) refs.push({ name: 'detached', id: st.head.detached, kind: 'detached' });
  if (withRemote) Object.entries(st.rt).forEach(([name, id]) => refs.push({ name, id, kind: 'rt' }));
  Object.entries(st.tags).forEach(([name, v]) => refs.push({ name, id: v.id, kind: 'tag' }));
  return refs;
}
const sig = (s = '') => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; };

/* ------------------------------------------------------------ three areas */
function Chip({ children, tone, onClick, title }) {
  return <motion.button layout initial={{ opacity: 0, scale: 0.6, y: -8 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.6 }} transition={{ type: 'spring', stiffness: 400, damping: 26 }} className={`gl-chip ${tone}`} onClick={onClick} title={title} type="button">{children}</motion.button>;
}
function Areas({ st, last, onEdit }) {
  const s = status(st); const ht = treeOf(st, headId(st)); const unm = new Set(s.unmerged);
  const wd = Object.keys(st.wd).sort(); const staged = [...s.staged];
  const files = Object.keys(ht).sort(); const hid = headId(st);
  const lit = (k) => last && ((k === 1 && ['add'].includes(last.kind)) || (k === 2 && ['commit', 'merge', 'rebase', 'pull'].includes(last.kind) && !last.err) || (k === 3 && ['reset', 'restore', 'checkout', 'stash'].includes(last.kind) && !last.err));
  return (
    <div className="gl-areas">
      <div className="gl-col"><h5>📁 Working directory<small>your files on disk</small></h5>
        <div className="gl-chips"><AnimatePresence mode="popLayout">
          {wd.map((p) => { const tone = unm.has(p) ? 'conf' : st.index[p] === undefined ? 'new' : st.wd[p] !== st.index[p] ? 'mod' : 'ok'; return <Chip key={`w:${p}:${sig(st.wd[p])}`} tone={tone} onClick={() => onEdit?.(p)} title="click to edit this file">{p}<i>{{ conf: 'conflict', new: 'untracked', mod: 'modified', ok: 'clean' }[tone]}</i></Chip>; })}
        </AnimatePresence>{!wd.length && <em className="gl-none">empty</em>}</div>
      </div>
      <div className={`gl-arrow ${lit(1) ? 'lit' : ''} ${lit(3) ? 'litback' : ''}`}><span>git add</span><b>→</b><small>← restore / reset</small></div>
      <div className="gl-col"><h5>🧺 Staging area<small>the next commit, drafted</small></h5>
        <div className="gl-chips"><AnimatePresence mode="popLayout">
          {staged.map((x) => <Chip key={`s:${x.p}:${sig(st.index[x.p])}`} tone="stg">{x.p}<i>{x.kind}</i></Chip>)}
        </AnimatePresence>{!staged.length && <em className="gl-none">nothing staged</em>}</div>
      </div>
      <div className={`gl-arrow ${lit(2) ? 'lit' : ''}`}><span>git commit</span><b>→</b><small>checkout ←</small></div>
      <div className="gl-col"><h5>🗄️ Repository<small>{hid ? `HEAD = ${hid}` : 'no commits yet'}</small></h5>
        <div className="gl-chips"><AnimatePresence mode="popLayout">
          {files.map((p) => <Chip key={`r:${p}:${sig(ht[p])}`} tone="repo">{p}<i>saved</i></Chip>)}
        </AnimatePresence>{!files.length && <em className="gl-none">empty</em>}</div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- terminal */
function Out({ text }) {
  return (
    <>
      {text.split('\n').map((ln, i) => {
        const cls = /^\+(?!\+\+)/.test(ln) ? 'add' : /^-(?!--)/.test(ln) ? 'del' : /^(<<<<<<<|>>>>>>>|=======)/.test(ln) || /CONFLICT|error:|fatal:|rejected/.test(ln) ? 'bad' : '';
        const parts = ln.split(/(\((?:HEAD|origin\/|tag:|[\w/-]+, )[^)]*\)|\b[0-9a-f]{7}\b)/g);
        return <div key={i} className={cls}>{parts.map((p, j) => (/^\(.*\)$/.test(p) && j % 2 ? <span key={j} className="deco">{p}</span> : /^[0-9a-f]{7}$/.test(p) && j % 2 ? <span key={j} className="hash">{p}</span> : p))}{ln === '' ? ' ' : ''}</div>;
      })}
    </>
  );
}

/* ----------------------------------------------------------------- the lab */
export function buildWorld(lab) {
  let s = script(emptyState(), lab.setup || []);
  if (lab.world === 'cloned') { s = makeRemoteFrom(s); s = run(s, 'git clone').state; s = script(s, lab.after || []); }
  return s;
}

export default function GitLab({ lab, inject }) {
  const init = useMemo(() => buildWorld(lab), [lab]);
  const [st, setSt] = useState(init);
  const stRef = useRef(init);
  const [hist, setHist] = useState([]);
  const [last, setLast] = useState(null);
  const [val, setVal] = useState('');
  const [cmds, setCmds] = useState([]);
  const [done, setDone] = useState(() => new Set());
  const [sel, setSel] = useState(null);
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [hintOpen, setHintOpen] = useState(false);
  const pos = useRef(-1); const inp = useRef(null); const scroller = useRef(null); const fileN = useRef(1);
  const watch = lab.watch || [];

  const apply = useCallback((state, entry, label) => {
    stRef.current = state; setSt(state);
    if (entry) setHist((h) => [...h, entry]);
    if (label) setLast({ kind: entry?.kind, say: entry?.say, err: entry?.err, cmd: label });
  }, []);

  const teammate = useCallback((note) => {
    const r = teammatePush(stRef.current, lab.teammateFile);
    apply(r.state, { cmd: '# teammate pushes to origin', out: r.out, err: r.err, say: r.say, kind: 'remote', note }, 'teammate');
  }, [apply, lab.teammateFile]);

  const exec = useCallback((line, note) => {
    const l = line.trim(); if (!l) return;
    if (l === 'clear') { setHist([]); return; }
    if (l === '#teammate') { teammate(note); return; }
    const r = run(stRef.current, l);
    apply(r.state, { cmd: l, out: r.out, err: r.err, say: r.say, kind: r.kind, note }, l);
    const nc = [...cmds, l]; setCmds(nc);
    if (lab.tasks) {
      setDone((d) => { const nd = new Set(d); lab.tasks.forEach((t, i) => { if (!nd.has(i) && t.done(r.state, nc, l, r)) nd.add(i); }); return nd; });
    }
    setSel(null);
  }, [apply, cmds, lab.tasks, teammate]);

  const reset = useCallback(() => {
    stRef.current = init; setSt(init); setHist([]); setLast(null); setCmds([]); setDone(new Set()); setIdx(0); setPlaying(false); setSel(null); setHintOpen(false); fileN.current = 1;
  }, [init]);
  useEffect(() => { reset(); }, [reset]);

  useEffect(() => { if (inject?.cmd) { setVal(inject.cmd); setTimeout(() => inp.current?.focus(), 50); } }, [inject]);
  useEffect(() => { scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' }); }, [hist]);

  // watch mode
  const step = useCallback(() => { if (idx < watch.length) { exec(watch[idx].cmd, watch[idx].note); setIdx((i) => i + 1); } }, [idx, watch, exec]);
  useEffect(() => {
    if (!playing) return undefined;
    if (idx >= watch.length) { setPlaying(false); return undefined; }
    const t = setTimeout(step, idx === 0 ? 400 : 2300);
    return () => clearTimeout(t);
  }, [playing, idx, step, watch.length]);
  const play = () => { if (idx >= watch.length || idx === 0) { reset(); setTimeout(() => setPlaying(true), 60); } else setPlaying(true); };

  const submit = (e) => { e.preventDefault(); exec(val); setVal(''); pos.current = -1; };
  const onKey = (e) => {
    if (e.key === 'ArrowUp' && cmds.length) { e.preventDefault(); pos.current = Math.min(cmds.length - 1, pos.current + 1); setVal(cmds[cmds.length - 1 - pos.current]); }
    if (e.key === 'ArrowDown') { e.preventDefault(); pos.current = Math.max(-1, pos.current - 1); setVal(pos.current < 0 ? '' : cmds[cmds.length - 1 - pos.current]); }
  };
  const newFile = () => { const names = lab.newFiles || []; const n = fileN.current++; const f = names[n - 1] || `file${n}.txt`; exec(`echo "hello from ${f}" > ${f}`); };
  const editFile = (p) => exec(`echo "edit ${st.seq}" >> ${p}`);
  const refs = useMemo(() => refsOf(st), [st]);
  const ghosts = useMemo(() => st.reflog.map((r) => r.id), [st.reflog]);
  const remoteRefs = useMemo(() => (st.remote ? Object.entries(st.remote.branches).map(([name, id]) => ({ name, id, kind: 'branch', current: false })) : []), [st.remote]);
  const nextTask = lab.tasks ? lab.tasks.findIndex((_, i) => !done.has(i)) : -1;
  const allDone = lab.tasks && nextTask === -1;
  const s2 = sel && st.commits[sel];
  const ab = aheadBehind(st);
  const cur = watch[idx - 1];

  return (
    <div className="gl">
      <div className="gl-bar">
        <b className="gl-title">{lab.title || 'Git sandbox'}</b>
        <span className="gl-meta">{st.initialized ? <>on <code>{st.head.detached ? `detached @ ${st.head.detached}` : st.head.branch}</code>{ab && <> · {ab.ahead ? `↑${ab.ahead}` : ''}{ab.behind ? ` ↓${ab.behind}` : ''}{!ab.ahead && !ab.behind ? ' in sync' : ''}</>}{st.stash.length ? ` · 📦 ${st.stash.length} stashed` : ''}</> : 'no repository yet'}</span>
        <span className="gl-spacer" />
        {watch.length > 0 && (<>
          <button type="button" className="gl-btn go" onClick={playing ? () => setPlaying(false) : play}>{playing ? '⏸ Pause' : idx > 0 && idx < watch.length ? '▶ Resume' : '▶ Watch it happen'}</button>
          <button type="button" className="gl-btn" onClick={() => { if (idx === 0) reset(); setTimeout(step, idx === 0 ? 80 : 0); }} disabled={playing || idx >= watch.length}>⏭ Step</button>
        </>)}
        <button type="button" className="gl-btn" onClick={newFile}>＋ New file</button>
        {st.remote && <button type="button" className="gl-btn" onClick={() => teammate()}>🧑‍💻 Teammate pushes</button>}
        <button type="button" className="gl-btn" onClick={reset}>↺ Reset</button>
      </div>

      {watch.length > 0 && idx > 0 && (
        <motion.div key={idx} className="gl-watch" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}>
          <span className="gl-step">Step {Math.min(idx, watch.length)}/{watch.length}</span> <code>{cur?.cmd}</code> — {cur?.note || last?.say}
        </motion.div>
      )}

      <div className="gl-graphs">
        <div className="gl-gwrap"><small className="gl-cap">💻 Your repository — commit graph (click a commit)</small>
          <Graph st={st} refs={refs} ghosts={ghosts} sel={sel} onSel={setSel} empty={<>No commits yet. Type <code>git init</code>, make a file, then <code>git add .</code> and <code>git commit -m "first"</code>.</>} />
          {s2 && <div className="gl-sel"><b>{s2.id}</b> “{s2.msg}” · by {s2.author} · parent{s2.parents.length > 1 ? 's' : ''}: {s2.parents.join(', ') || 'none (root)'} · files: {Object.keys(s2.files).join(', ') || '—'}</div>}
        </div>
        {st.remote && (
          <div className="gl-gwrap remote"><small className="gl-cap">☁️ Remote “origin” (GitHub) — what your team sees</small>
            <Graph st={st} refs={remoteRefs} ghosts={[]} empty="The remote is empty. Push something!" />
          </div>
        )}
      </div>

      <Areas st={st} last={last} onEdit={editFile} />

      <div className="gl-lower">
        <div className="gl-term">
          <div className="gl-tbar"><i /><i /><i /><span>terminal — sandbox (nothing leaves your browser)</span></div>
          <div className="gl-tbody" ref={scroller} onClick={() => inp.current?.focus()}>
            {!hist.length && <div className="gl-hint">Type a command below, or use the buttons above. <code>help</code> lists what works. Chips on the right edit files when clicked.</div>}
            {hist.map((h, i) => (
              <div key={i} className="gl-line">
                <div className="gl-cmd"><span>$</span> {h.cmd}</div>
                {h.out && <div className={`gl-out ${h.err ? 'err' : ''}`}><Out text={h.out} /></div>}
              </div>
            ))}
          </div>
          <form onSubmit={submit} className="gl-form"><span>$</span><input ref={inp} value={val} onChange={(e) => setVal(e.target.value)} onKeyDown={onKey} placeholder="git status" spellCheck={false} autoCapitalize="off" autoCorrect="off" aria-label="Git command" /><button type="submit">Run ⏎</button></form>
        </div>

        <div className="gl-side">
          <div className="gl-explain" aria-live="polite">
            <b>💡 What just happened</b>
            <AnimatePresence mode="wait"><motion.p key={last?.cmd + String(hist.length)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>{last ? (last.say || (last.err ? 'That command was refused. Read the message in the terminal: Git usually tells you the fix.' : 'Done.')) : 'Run a command and I will explain, in plain words, exactly what changed.'}</motion.p></AnimatePresence>
          </div>
          {lab.tasks && (
            <div className="gl-tasks">
              <b>🎯 Your mission {done.size}/{lab.tasks.length}</b>
              <ol>
                {lab.tasks.map((t, i) => <li key={i} className={done.has(i) ? 'ok' : i === nextTask ? 'now' : ''}><span>{done.has(i) ? '✓' : i + 1}</span>{t.t}</li>)}
              </ol>
              {!allDone && lab.tasks[nextTask]?.hint && (hintOpen
                ? <div className="gl-hintbox">Try: <button type="button" onClick={() => { setVal(lab.tasks[nextTask].hint); inp.current?.focus(); }}>{lab.tasks[nextTask].hint}</button></div>
                : <button type="button" className="gl-btn" onClick={() => setHintOpen(true)}>Need a hint?</button>)}
              {allDone && <motion.div className="gl-win" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>🎉 Mission complete! Keep experimenting or move on.</motion.div>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
