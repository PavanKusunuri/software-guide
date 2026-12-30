import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const h4 = (s) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16).padStart(7, '0').slice(0, 7); };

/* ---------------------------------------------------- interactive rebase (rewrite history) */
const ACTIONS = { pick: 'keep as is', reword: 'keep, new message', squash: 'meld into previous (keep both messages)', fixup: 'meld into previous (discard this message)', drop: 'delete this commit' };
export function IRebase() {
  const init = [{ id: 1, msg: 'add login form' }, { id: 2, msg: 'oops typo' }, { id: 3, msg: 'WIP' }, { id: 4, msg: 'add form validation' }, { id: 5, msg: 'fix validation bug' }, { id: 6, msg: 'debug console.log' }]
    .map((c) => ({ ...c, a: 'pick', nm: '', h: h4(c.msg) }));
  const [rows, setRows] = useState(init); const [res, setRes] = useState(null);
  const set = (i, patch) => { setRows((r) => r.map((x, k) => (k === i ? { ...x, ...patch } : x))); setRes(null); };
  const move = (i, d) => { setRows((r) => { const n = [...r]; const j = i + d; if (j < 0 || j >= n.length) return r; [n[i], n[j]] = [n[j], n[i]]; return n; }); setRes(null); };
  const go = () => {
    const out = [];
    rows.forEach((c) => {
      if (c.a === 'drop') return;
      if ((c.a === 'squash' || c.a === 'fixup') && out.length) { const l = out[out.length - 1]; l.from.push(c.h); if (c.a === 'squash') l.msg += ` + ${c.msg}`; return; }
      out.push({ msg: c.a === 'reword' && c.nm ? c.nm : c.msg, from: [c.h] });
    });
    setRes(out.map((o) => ({ ...o, h: h4(o.msg + o.from.join()) })));
  };
  return (
    <div className="ci-card">
      <div className="ci-head"><b>🧰 Interactive rebase — <code>git rebase -i HEAD~6</code></b><span className="gl-spacer" /><button type="button" className="gl-btn" onClick={() => { setRows(init); setRes(null); }}>↺ Reset</button></div>
      <p className="ci-note first">Git opens a to-do list, oldest commit on top. Change the verb in front of each line, reorder with the arrows, then save. Try squashing the messy commits into the first one and dropping the debug line.</p>
      <div className="wd-rb">
        {rows.map((c, i) => (
          <motion.div layout key={c.id} className={`wd-rbrow ${c.a}`}>
            <span className="mv"><button type="button" onClick={() => move(i, -1)} aria-label="move up">▲</button><button type="button" onClick={() => move(i, 1)} aria-label="move down">▼</button></span>
            <select value={c.a} onChange={(e) => set(i, { a: e.target.value })} aria-label={`action for ${c.msg}`}>{Object.keys(ACTIONS).map((a) => <option key={a}>{a}</option>)}</select>
            <code>{c.h}</code>
            {c.a === 'reword' ? <input value={c.nm} placeholder={c.msg} onChange={(e) => set(i, { nm: e.target.value })} aria-label="new message" /> : <span className="m">{c.msg}</span>}
            <small>{ACTIONS[c.a]}</small>
          </motion.div>
        ))}
      </div>
      <div className="ci-opts"><button type="button" className="gl-btn go" onClick={go}>💾 Save & run rebase</button></div>
      <AnimatePresence>
        {res && (
          <motion.div className="wd-rbres" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <b>Result: {rows.length} commits → {res.length} clean commits</b>
            {res.map((r, i) => <motion.div key={r.h} initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: i * 0.12 }}><code>{r.h}</code> {r.msg}<small> ← from {r.from.join(', ')} (new hash!)</small></motion.div>)}
            <p>Every rewritten commit got a <b>new hash</b>, so this is history rewriting. Do it freely on your own branch before opening a PR; never on a branch others have already pulled.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------------------------------------------------- git bisect */
export function Bisect() {
  const N = 16;
  const [bad0, setBad0] = useState(11);
  const [lo, setLo] = useState(0); const [hi, setHi] = useState(N - 1); const [steps, setSteps] = useState(0); const [auto, setAuto] = useState(false);
  const found = hi - lo <= 1; const mid = Math.floor((lo + hi) / 2);
  const reset = () => { setBad0(1 + Math.floor(Math.random() * (N - 2))); setLo(0); setHi(N - 1); setSteps(0); setAuto(false); };
  const answer = (isBad) => { if (found) return; setSteps((s) => s + 1); if (isBad) setHi(mid); else setLo(mid); };
  useEffect(() => { if (!auto || found) { if (found) setAuto(false); return undefined; } const t = setTimeout(() => answer(mid >= bad0), 1100); return () => clearTimeout(t); }); // eslint-disable-line
  return (
    <div className="ci-card">
      <div className="ci-head"><b>🔍 git bisect — find the commit that broke it</b><span className="gl-spacer" /><button type="button" className="gl-btn" onClick={reset}>🎲 New bug</button></div>
      <p className="ci-note first">The app worked at the first commit and is broken at the last. Instead of checking 16 commits one by one, bisect checks the <b>middle</b> and halves the search each time.</p>
      <div className="wd-bis">
        {Array.from({ length: N }, (_, i) => {
          const st = i <= lo ? 'good' : i >= hi ? 'bad' : 'unk';
          return <motion.div key={i} className={`${st} ${i === mid && !found ? 'test' : ''} ${found && i === hi ? 'cul' : ''}`} animate={{ scale: i === mid && !found ? 1.18 : 1 }}>{i + 1}{i === 0 ? <small>good</small> : i === N - 1 ? <small>bad</small> : null}</motion.div>;
        })}
      </div>
      {found ? <motion.div className="ci-verdict bad" initial={{ scale: 0.9 }} animate={{ scale: 1 }}>🎯 Culprit: commit #{hi + 1} — found in <b>{steps}</b> tests instead of up to {N - 1}. With 1,000 commits it takes only ~10.</motion.div>
        : <div className="ci-opts"><span className="ci-q">Git checked out commit <b>#{mid + 1}</b>. Does the app work?</span><button type="button" className="gl-btn go" onClick={() => answer(false)}>✅ git bisect good</button><button type="button" className="gl-btn" onClick={() => answer(true)}>❌ git bisect bad</button><button type="button" className="gl-btn" onClick={() => setAuto(true)} disabled={auto}>🤖 git bisect run ./test.sh</button></div>}
      <pre className="ci-log">{`git bisect start\ngit bisect bad            # current commit is broken\ngit bisect good <hash-of-commit-1>\n# …answer good/bad as Git checks out the middle each time…\ngit bisect reset          # go back when finished`}</pre>
    </div>
  );
}

/* ---------------------------------------------------- pull request journey */
const FLOW = [
  { who: 0, ic: '🌿', t: 'Branch off main', cmd: 'git switch -c feature/dark-mode', d: 'Work in isolation: main stays safe and deployable while you experiment.' },
  { who: 0, ic: '💾', t: 'Commit small, logical steps', cmd: 'git add . && git commit -m "Add dark theme tokens"', d: 'Several focused commits beat one giant “stuff” commit. Reviewers (and git bisect) will thank you.' },
  { who: 1, ic: '⬆️', t: 'Push the branch', cmd: 'git push -u origin feature/dark-mode', d: 'Your commits are now on GitHub. -u links your local branch to the remote one.' },
  { who: 1, ic: '📬', t: 'Open a Pull Request', cmd: 'gh pr create   # or click the button', d: 'A PR is a conversation about merging your branch into main. Describe WHAT and WHY.' },
  { who: 2, ic: '🤖', t: 'CI runs automatically', cmd: '# lint · tests · security scan · preview deploy', d: 'No human involved. Failures show up as red ❌ right on the PR and can block the merge.' },
  { who: 3, ic: '👀', t: 'Teammate reviews', cmd: '# comments, suggestions, “request changes”', d: 'A second pair of eyes catches bugs, shares knowledge and keeps the codebase consistent.' },
  { who: 0, ic: '🔧', t: 'Address feedback, push again', cmd: 'git commit -am "Fix contrast" && git push', d: 'The PR updates itself and CI re-runs on the new commit.' },
  { who: 1, ic: '✅', t: 'Approve & merge', cmd: '# Merge commit · Squash · Rebase and merge', d: 'Merge strategies: keep every commit, squash into one clean commit, or rebase for a straight line.' },
  { who: 2, ic: '🚀', t: 'CD deploys main', cmd: '# merge to main triggers the deploy pipeline', d: 'The change is built once, tested again on main, and rolled out to production.' },
  { who: 0, ic: '🧹', t: 'Clean up & sync', cmd: 'git switch main && git pull && git branch -d feature/dark-mode', d: 'Delete the merged branch and fast-forward your local main to match the remote.' },
];
const WHO = ['💻 You (local)', '🐙 GitHub', '🤖 CI / CD', '🧑‍💻 Teammate'];
export function PRFlow() {
  const [i, setI] = useState(0); const [play, setPlay] = useState(false);
  useEffect(() => { if (!play) return undefined; if (i >= FLOW.length - 1) { setPlay(false); return undefined; } const t = setTimeout(() => setI((x) => x + 1), 2400); return () => clearTimeout(t); }, [play, i]);
  const s = FLOW[i];
  return (
    <div className="ci-card">
      <div className="ci-head"><b>The life of a pull request</b><span className="gl-spacer" /><button type="button" className="gl-btn go" onClick={() => { if (i >= FLOW.length - 1) setI(0); setPlay((p) => !p); }}>{play ? '⏸ Pause' : '▶ Play the journey'}</button></div>
      <div className="wd-lanes">
        {WHO.map((w, k) => <div key={w} className={s.who === k ? 'on' : ''}><span>{w}</span>{s.who === k && <motion.div layoutId="pr-token" className="tok" transition={{ type: 'spring', stiffness: 200, damping: 20 }}>{s.ic}</motion.div>}</div>)}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={i} className="wd-step" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
          <b>{i + 1}. {s.t}</b><code>{s.cmd}</code><p>{s.d}</p>
        </motion.div>
      </AnimatePresence>
      <div className="ci-dots">{FLOW.map((_, k) => <button type="button" key={k} className={k === i ? 'on' : k < i ? 'past' : ''} onClick={() => { setPlay(false); setI(k); }} aria-label={`step ${k + 1}`} />)}</div>
    </div>
  );
}

/* ---------------------------------------------------- branching strategies */
export function Strategies() {
  const [k, setK] = useState('trunk');
  const draw = (d, c, w = 4, dl = 0) => <motion.path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1, delay: dl }} />;
  const dot = (x, y, c, dl = 0) => <motion.circle cx={x} cy={y} r="6" fill={c} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: dl + 0.5 }} />;
  const txt = (x, y, t, c = '#aeb7cb') => <text x={x} y={y} fontSize="12" fill={c} fontWeight="600">{t}</text>;
  return (
    <div className="ci-card">
      <div className="ci-tabs">{[['trunk', '🌲 Trunk-based development'], ['flow', '🌊 GitFlow']].map(([id, n]) => <button type="button" key={id} className={k === id ? 'on' : ''} onClick={() => setK(id)}>{n}</button>)}</div>
      <svg key={k} viewBox="0 0 600 190" className="wd-svg" role="img" aria-label={k === 'trunk' ? 'Trunk based branching' : 'GitFlow branching'}>
        {k === 'trunk' ? (<>
          {draw('M20 50 L580 50', '#3ddc84')}{txt(22, 38, 'main (always deployable)', '#3ddc84')}
          {draw('M90 50 L110 110 L170 110 L190 50', '#4cc9f0', 3, 0.3)}{txt(100, 130, 'branch: a few hours', '#4cc9f0')}
          {draw('M250 50 L270 110 L320 110 L340 50', '#b57bff', 3, 0.6)}{txt(250, 130, 'branch: < 1 day', '#b57bff')}
          {draw('M420 50 L440 110 L500 110 L520 50', '#f5c542', 3, 0.9)}{txt(420, 130, 'branch: < 1 day', '#f5c542')}
          {[40, 90, 190, 250, 340, 420, 520, 565].map((x, i) => dot(x, 50, '#3ddc84', i * 0.1))}
          {txt(20, 170, '🚩 Unfinished work hides behind feature flags, so main can be released at any moment.', '#e3e7f1')}
        </>) : (<>
          {draw('M20 30 L580 30', '#3ddc84')}{txt(22, 20, 'main (releases only)', '#3ddc84')}
          {draw('M20 105 L580 105', '#4cc9f0', 4, 0.2)}{txt(22, 95, 'develop (integration)', '#4cc9f0')}
          {draw('M100 105 L130 155 L230 155 L260 105', '#b57bff', 3, 0.5)}{txt(140, 175, 'feature/*', '#b57bff')}
          {draw('M330 105 L350 68 L420 68 L440 30', '#f5c542', 3, 0.8)}{draw('M420 68 L450 105', '#f5c542', 3, 1)}{txt(340, 60, 'release/1.2', '#f5c542')}
          {draw('M500 30 L515 5 L535 5 L550 30', '#ff7a59', 3, 1.2)}{txt(505, 22, '', '#ff7a59')}{txt(470, 12, 'hotfix', '#ff7a59')}
          {[40, 440, 550].map((x, i) => dot(x, 30, '#3ddc84', i * 0.2))}{[60, 260, 450].map((x, i) => dot(x, 105, '#4cc9f0', i * 0.2))}
        </>)}
      </svg>
      <div className="ci-compare">
        {k === 'trunk'
          ? <><div><h5>✅ Best when</h5><ul><li>You deploy often (CI/CD)</li><li>Strong automated tests</li><li>Small, fast-moving teams</li></ul></div><div><h5>⚠️ Needs</h5><ul><li>Feature flags</li><li>Fast CI (minutes, not hours)</li><li>Discipline: tiny PRs</li></ul></div></>
          : <><div><h5>✅ Best when</h5><ul><li>Scheduled, versioned releases (mobile apps, on-prem)</li><li>Several versions supported in parallel</li></ul></div><div><h5>⚠️ Cost</h5><ul><li>Long-lived branches → painful merges</li><li>Slower feedback; hard to do true CD</li></ul></div></>}
      </div>
    </div>
  );
}

/* ---------------------------------------------------- the three areas, explained as a story */
export function Snapshots() {
  const [n, setN] = useState(3);
  const src = useMemo(() => ['index.html', 'style.css', 'app.js'], []);
  const full = useRef(null);
  return (
    <div className="ci-card" ref={full}>
      <div className="ci-head"><b>📸 Git stores snapshots, not differences</b><span className="gl-spacer" />
        <button type="button" className="gl-btn go" onClick={() => setN((x) => (x >= 5 ? 1 : x + 1))}>＋ Commit a change</button></div>
      <div className="wd-snaps">
        {Array.from({ length: n }, (_, i) => (
          <motion.div key={i} className="snap" initial={{ opacity: 0, y: 14, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }}>
            <b>v{i + 1}</b>
            {src.map((f, k) => { const changed = (i + k) % 3 === 0 && i > 0; return <span key={f} className={i === 0 || changed ? 'new' : 'same'}>{f}{i === 0 || changed ? '' : ' ⟵ same'}</span>; })}
            {i > 0 && <i>←</i>}
          </motion.div>
        ))}
      </div>
      <p className="ci-note">Each commit is a full snapshot of the project. Unchanged files are not copied again: the snapshot just <b>points to the identical stored file</b> (grey). That is why branching and switching are so fast, and why every commit can be rebuilt exactly.</p>
    </div>
  );
}
