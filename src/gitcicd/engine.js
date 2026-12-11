/* A small, honest Git simulator. Pure functions: run(state, line) -> { state, out, err, say, kind }.
   Files are whole-file strings; merges are file-level 3-way (a simplification, noted in the UI). */

const clone = (o) => JSON.parse(JSON.stringify(o));
const hash = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16).padStart(8, '0').slice(0, 7);
};

export function emptyState() {
  return {
    seq: 0, initialized: false, commits: {}, branches: {}, head: { branch: 'main' },
    tags: {}, rt: {}, tracking: {}, remote: null, wd: {}, index: {}, stash: [], op: null,
    reflog: [], config: {}, ignore: [],
  };
}

export const headId = (st) => (st.head.detached ? st.head.detached : st.branches[st.head.branch] || null);
export const treeOf = (st, id) => (id && st.commits[id] ? st.commits[id].files : {});
export function ancestors(st, id) {
  const seen = new Set(); const stack = id ? [id] : [];
  while (stack.length) { const c = stack.pop(); if (seen.has(c) || !st.commits[c]) continue; seen.add(c); stack.push(...st.commits[c].parents); }
  return seen;
}
export function mergeBase(st, a, b) {
  const A = ancestors(st, a); const B = ancestors(st, b);
  let best = null;
  for (const id of A) if (B.has(id) && (!best || st.commits[id].t > st.commits[best].t)) best = id;
  return best;
}
const union = (...os) => [...new Set(os.flatMap((o) => Object.keys(o)))];
const changedPaths = (a, b) => union(a, b).filter((p) => a[p] !== b[p]);

function mkCommit(st, { parents, msg, files, author }) {
  st.seq++;
  let id = hash(parents.join() + msg + st.seq + JSON.stringify(files));
  while (st.commits[id]) id = hash(id + 'x');
  st.commits[id] = { id, parents, msg, files: clone(files), t: st.seq, author: author || st.config['user.name'] || 'you' };
  return id;
}
const note = (st, id, text) => st.reflog.unshift({ id, text });

/* ---------- revisions ---------- */
function resolveBase(st, r) {
  if (r === 'HEAD' || r === '@') return headId(st);
  if (st.branches[r]) return st.branches[r];
  if (st.rt[r]) return st.rt[r];
  if (st.tags[r]) return st.tags[r].id;
  if (r.length >= 3) { const m = Object.keys(st.commits).filter((k) => k.startsWith(r)); if (m.length === 1) return m[0]; }
  return null;
}
export function resolve(st, rev) {
  if (!rev) return null;
  const m = rev.match(/^(.*?)((?:[~^]\d*)+)$/);
  let id = resolveBase(st, m && m[1] ? m[1] : rev);
  if (!id || !m || !m[1]) return id;
  for (const [, op, n] of m[2].matchAll(/([~^])(\d*)/g)) {
    const k = n === '' ? 1 : +n;
    if (op === '~') { for (let i = 0; i < k; i++) { id = st.commits[id]?.parents[0]; if (!id) return null; } } else { id = st.commits[id]?.parents[k - 1]; if (!id) return null; }
  }
  return id;
}

/* ---------- arg parsing ---------- */
function parseArgs(args, valued = []) {
  const f = new Set(); const v = {}; const pos = []; let after = null;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--') { after = args.slice(i + 1); break; }
    if (a.startsWith('--')) {
      const [k, val] = a.slice(2).split('=');
      if (val !== undefined) v[k] = val; else if (valued.includes(k) && i + 1 < args.length) v[k] = args[++i]; else f.add(k);
    } else if (/^-\d+$/.test(a)) v.n = a.slice(1);
    else if (a.startsWith('-') && a.length > 1) {
      const ch = a.slice(1);
      for (let j = 0; j < ch.length; j++) {
        const c = ch[j];
        if (valued.includes(c)) { if (j === ch.length - 1) { if (i + 1 < args.length) v[c] = args[++i]; } else { v[c] = ch.slice(j + 1); } break; }
        f.add(c);
      }
    } else pos.push(a);
  }
  return { f, v, pos, after };
}
function tokenize(line) {
  const out = []; let cur = ''; let q = null; let has = false;
  for (const ch of line) {
    if (q) { if (ch === q) q = null; else cur += ch; } else if (ch === '"' || ch === "'") { q = ch; has = true; } else if (/\s/.test(ch)) { if (cur || has) out.push(cur); cur = ''; has = false; } else cur += ch;
  }
  if (cur || has) out.push(cur);
  return out;
}

/* ---------- status / ignore ---------- */
function ignored(st, p) {
  const pats = (st.wd['.gitignore'] || '').split('\n').map((s) => s.trim()).filter((s) => s && !s.startsWith('#'));
  return pats.some((g) => (g.startsWith('*') ? p.endsWith(g.slice(1)) : g.endsWith('/') ? p.startsWith(g) : p === g));
}
export function status(st) {
  const ht = treeOf(st, headId(st));
  const unmerged = new Set(st.op?.conflicts || []);
  const staged = []; const unstaged = []; const untracked = [];
  for (const p of union(st.index, ht)) {
    if (unmerged.has(p)) continue;
    if (st.index[p] !== ht[p]) staged.push({ p, kind: ht[p] === undefined ? 'new file' : st.index[p] === undefined ? 'deleted' : 'modified' });
  }
  for (const p of Object.keys(st.index)) {
    if (unmerged.has(p)) continue;
    if (st.wd[p] === undefined) unstaged.push({ p, kind: 'deleted' }); else if (st.wd[p] !== st.index[p]) unstaged.push({ p, kind: 'modified' });
  }
  for (const p of Object.keys(st.wd)) if (st.index[p] === undefined && !ignored(st, p)) untracked.push(p);
  return { staged, unstaged, untracked, unmerged: [...unmerged] };
}
export function aheadBehind(st) {
  const up = st.tracking[st.head.branch]; const tip = headId(st);
  if (!up || !st.rt[up] || !tip) return null;
  const A = ancestors(st, tip); const B = ancestors(st, st.rt[up]);
  return { up, ahead: [...A].filter((x) => !B.has(x)).length, behind: [...B].filter((x) => !A.has(x)).length };
}

/* ---------- tree movement & merging ---------- */
function moveToTree(st, newTree, verb) {
  const old = treeOf(st, headId(st));
  const bad = [];
  for (const p of changedPaths(old, newTree)) {
    const dirty = st.index[p] !== old[p] || st.wd[p] !== old[p];
    if (dirty && !(st.wd[p] === newTree[p] && st.index[p] === newTree[p])) bad.push(p);
  }
  if (bad.length) return `error: Your local changes to the following files would be overwritten by ${verb}:\n\t${bad.join('\n\t')}\nPlease commit your changes or stash them before you ${verb === 'checkout' ? 'switch branches' : 'continue'}.\nAborting`;
  for (const p of changedPaths(old, newTree)) {
    if (newTree[p] === undefined) { delete st.wd[p]; delete st.index[p]; } else { st.wd[p] = newTree[p]; st.index[p] = newTree[p]; }
  }
  return null;
}
const markers = (o, t, on, tn) => `<<<<<<< ${on}\n${o ?? ''}\n=======\n${t ?? ''}\n>>>>>>> ${tn}`;
function merge3(base, ours, theirs, on = 'HEAD', tn = 'theirs') {
  const merged = {}; const conflicts = {};
  for (const p of union(base, ours, theirs)) {
    const b = base[p]; const o = ours[p]; const t = theirs[p];
    let r;
    if (o === t) r = o; else if (b === o) r = t; else if (b === t) r = o; else { conflicts[p] = markers(o, t, on, tn); r = o; }
    if (r !== undefined) merged[p] = r;
  }
  return { merged, conflicts };
}
/* apply a 3-way result to the working tree; on conflicts, enter an in-progress operation */
function applyThreeWay(st, { base, theirsTree, kind, parents, msg, on, tn, verb = 'merge', squash = false }) {
  const ours = treeOf(st, headId(st));
  const { merged, conflicts } = merge3(base, ours, theirsTree, on, tn);
  const err = moveToTree(st, merged, verb);
  if (err) return { err };
  const names = Object.keys(conflicts);
  if (names.length) {
    for (const p of names) st.wd[p] = conflicts[p];
    st.op = { kind, parents, msg, conflicts: names, squash };
    return { conflicts: names };
  }
  return { merged };
}

/* ---------- commit / diff helpers ---------- */
function commitNow(st, msg, opts = {}) {
  const tree = clone(st.index);
  const tip = headId(st);
  let parents = st.op?.parents || (tip ? [tip] : []);
  let m = msg;
  if (opts.amend && tip) { parents = st.commits[tip].parents; m = msg ?? st.commits[tip].msg; }
  const id = mkCommit(st, { parents, msg: m, files: tree });
  if (st.head.detached) st.head.detached = id; else st.branches[st.head.branch] = id;
  st.op = null;
  note(st, id, `${opts.amend ? 'commit (amend)' : st.commits[id].parents.length > 1 ? 'commit (merge)' : 'commit'}: ${m}`);
  return id;
}
function lineDiff(a, b) {
  const x = a === undefined ? [] : a.split('\n'); const y = b === undefined ? [] : b.split('\n');
  let s = 0; while (s < x.length && s < y.length && x[s] === y[s]) s++;
  let e = 0; while (e < x.length - s && e < y.length - s && x[x.length - 1 - e] === y[y.length - 1 - e]) e++;
  return [...x.slice(s, x.length - e).map((l) => `-${l}`), ...y.slice(s, y.length - e).map((l) => `+${l}`)];
}
function treeDiff(a, b) {
  const out = [];
  for (const p of changedPaths(a, b)) {
    out.push(`diff --git a/${p} b/${p}`);
    if (a[p] === undefined) out.push('new file mode 100644'); else if (b[p] === undefined) out.push('deleted file mode 100644');
    out.push(`--- ${a[p] === undefined ? '/dev/null' : 'a/' + p}`, `+++ ${b[p] === undefined ? '/dev/null' : 'b/' + p}`, '@@ changes @@', ...lineDiff(a[p], b[p]));
  }
  return out.join('\n');
}
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
function decorations(st) {
  const m = {}; const add = (id, l) => { if (id) (m[id] ||= []).push(l); };
  const hid = headId(st);
  if (st.head.detached) add(hid, 'HEAD'); else add(hid, `HEAD -> ${st.head.branch}`);
  for (const [b, id] of Object.entries(st.branches)) if (!(b === st.head.branch && !st.head.detached)) add(id, b);
  for (const [b, id] of Object.entries(st.rt)) add(id, b);
  for (const [t, v] of Object.entries(st.tags)) add(v.id, `tag: ${t}`);
  return m;
}
function logOrder(st, starts) {
  const seen = new Set(); const stack = [...starts];
  while (stack.length) { const c = stack.pop(); if (seen.has(c) || !st.commits[c]) continue; seen.add(c); stack.push(...st.commits[c].parents); }
  return [...seen].sort((a, b) => st.commits[b].t - st.commits[a].t);
}
const when = (t) => new Date(Date.UTC(2026, 11, 11, 9, t)).toUTCString().replace(' GMT', ' +0000');

/* ---------- remote helpers ---------- */
export function makeRemoteFrom(src) {
  const st = emptyState();
  st.seq = src.seq; st.commits = clone(src.commits);
  st.remote = { name: 'origin', url: 'https://github.com/team/app.git', branches: clone(src.branches) };
  return st;
}
export function teammatePush(st, file, branch = 'main') {
  const s = clone(st);
  if (!s.remote) return { state: s, out: 'No remote.', err: true };
  const tip = s.remote.branches[branch];
  const tree = clone(treeOf(s, tip));
  const f = file || `team-${s.seq + 1}.txt`;
  tree[f] = file ? `${tree[f] || ''}${tree[f] ? '\n' : ''}teammate change` : 'added by a teammate';
  const id = mkCommit(s, { parents: tip ? [tip] : [], msg: `Teammate: update ${f}`, files: tree, author: 'sam' });
  s.remote.branches[branch] = id;
  return { state: s, out: `(a teammate pushed ${id} to origin/${branch})`, say: `A teammate pushed a new commit to origin/${branch}. Your laptop does not know yet — that is why it is not on your graph until you fetch.`, kind: 'remote' };
}

/* ---------- the command runner ---------- */
const NOT_SIMULATED = ['bisect', 'submodule', 'worktree', 'gc', 'fsck', 'grep', 'shortlog', 'archive', 'rerere', 'filter-branch', 'format-patch', 'apply', 'am', 'notes', 'prune', 'maintenance', 'sparse-checkout', 'subtree', 'lfs', 'hook'];

export function run(prev, line) {
  const st = clone(prev);
  const res = (out = '', extra = {}) => ({ state: st, out, err: false, ...extra });
  const bad = (out) => ({ state: prev, out, err: true });
  const toks = tokenize(line.trim());
  if (!toks.length) return res('');
  const cmd = toks[0];

  /* ---- plain shell helpers ---- */
  if (cmd === 'echo') {
    const m = line.match(/^\s*echo\s+(.*?)\s*(>>?)\s*(\S+)\s*$/);
    if (!m) return res(toks.slice(1).join(' '));
    const text = m[1].replace(/^["']|["']$/g, ''); const f = m[3];
    st.wd[f] = m[2] === '>>' && st.wd[f] !== undefined ? `${st.wd[f]}\n${text}` : text;
    return res('', { kind: 'edit', say: `The file ${f} changed in your working directory. Git sees it but has not recorded anything yet.` });
  }
  if (cmd === 'touch') { toks.slice(1).forEach((f) => { if (st.wd[f] === undefined) st.wd[f] = ''; }); return res('', { kind: 'edit', say: 'New files appear in the working directory as untracked: Git sees them but is not tracking them yet.' }); }
  if (cmd === 'rm') { const files = toks.slice(1).filter((a) => !a.startsWith('-')); for (const f of files) { if (st.wd[f] === undefined) return bad(`rm: cannot remove '${f}': No such file`); delete st.wd[f]; } return res('', { kind: 'edit', say: 'File deleted from disk. Git notices it is gone, but the deletion is not staged yet.' }); }
  if (cmd === 'ls') return res(Object.keys(st.wd).sort().join('  ') || '(empty directory)');
  if (cmd === 'cat') { const f = toks[1]; return st.wd[f] === undefined ? bad(`cat: ${f}: No such file`) : res(st.wd[f]); }
  if (cmd === 'pwd') return res('/home/you/project');
  if (cmd === 'mkdir' || cmd === 'cd') return res('');
  if (cmd === 'help') return res('Try: git status · git add . · git commit -m "msg" · git log --oneline · git branch · git switch -c name · git merge name · git rebase main · git reset --hard HEAD~1 · git stash · git push · git pull\nFiles: echo "text" > file · echo "more" >> file · touch file · rm file · ls · cat file');
  if (cmd !== 'git') return bad(`${cmd}: command not found (this sandbox understands git plus echo, touch, rm, ls, cat)`);

  const sub = toks[1];
  const rest = toks.slice(2);
  if (!sub || sub === '--help' || sub === 'help') return res('usage: git <command> [<args>]\nType "help" for the commands this sandbox supports.');
  if (sub === '--version' || sub === 'version') return res('git version 2.47.0 (sandbox)');
  if (sub === 'init') {
    if (st.initialized) return res('Reinitialized existing Git repository');
    st.initialized = true; return res('Initialized empty Git repository in /home/you/project/.git/', { kind: 'init', say: 'A hidden .git folder now exists. That folder IS the repository: every commit, branch and tag lives inside it.' });
  }
  if (sub === 'clone') {
    if (!st.remote) return bad('fatal: repository not found');
    if (st.initialized) return bad('fatal: destination path already contains a repository');
    st.initialized = true;
    for (const [b, id] of Object.entries(st.remote.branches)) st.rt[`origin/${b}`] = id;
    const main = st.remote.branches.main ? 'main' : Object.keys(st.remote.branches)[0];
    st.branches[main] = st.remote.branches[main]; st.head = { branch: main }; st.tracking[main] = `origin/${main}`;
    st.wd = clone(treeOf(st, st.branches[main])); st.index = clone(st.wd);
    note(st, st.branches[main], `clone: from ${st.remote.url}`);
    return res(`Cloning into 'app'...\nremote: Enumerating objects: ${Object.keys(st.commits).length}, done.\nReceiving objects: 100%, done.`, { kind: 'fetch', say: 'clone = copy the ENTIRE history, create origin/* bookmarks for the remote branches, and check out main with tracking set up.' });
  }
  if (!st.initialized) return bad('fatal: not a git repository (or any of the parent directories): .git\nHint: run  git init  first.');

  const tip = headId(st);
  const ht = () => treeOf(st, headId(st));

  switch (sub) {
    case 'status': {
      const s = status(st); const ab = aheadBehind(st);
      const L = [st.head.detached ? `HEAD detached at ${st.head.detached}` : `On branch ${st.head.branch}`];
      if (ab) L.push(ab.ahead && ab.behind ? `Your branch and '${ab.up}' have diverged,\nand have ${ab.ahead} and ${ab.behind} different commits each, respectively.` : ab.ahead ? `Your branch is ahead of '${ab.up}' by ${plural(ab.ahead, 'commit')}.\n  (use "git push" to publish your local commits)` : ab.behind ? `Your branch is behind '${ab.up}' by ${plural(ab.behind, 'commit')}, and can be fast-forwarded.\n  (use "git pull" to update your local branch)` : `Your branch is up to date with '${ab.up}'.`);
      if (!tip) L.push('\nNo commits yet');
      if (st.op) L.push(`\nYou are in the middle of a ${st.op.kind}.\n  ${st.op.conflicts.length ? `(fix conflicts, then "git add" them and run "git commit")` : '(all conflicts fixed: run "git commit")'}\n  (use "git ${st.op.kind} --abort" to cancel)`);
      if (s.unmerged.length) L.push('\nUnmerged paths:\n  (use "git add <file>..." to mark resolution)\n' + s.unmerged.map((p) => `\tboth modified:   ${p}`).join('\n'));
      if (s.staged.length) L.push('\nChanges to be committed:\n  (use "git restore --staged <file>..." to unstage)\n' + s.staged.map((x) => `\t${x.kind}:   ${x.p}`).join('\n'));
      if (s.unstaged.length) L.push('\nChanges not staged for commit:\n  (use "git add <file>..." to update what will be committed)\n' + s.unstaged.map((x) => `\t${x.kind}:   ${x.p}`).join('\n'));
      if (s.untracked.length) L.push('\nUntracked files:\n  (use "git add <file>..." to include in what will be committed)\n' + s.untracked.map((p) => `\t${p}`).join('\n'));
      if (!s.staged.length && !s.unstaged.length && !s.untracked.length && !s.unmerged.length) L.push(tip ? '\nnothing to commit, working tree clean' : '\nnothing to commit (create/copy files and use "git add" to track)');
      else if (!s.staged.length && !s.unmerged.length) L.push('\nno changes added to commit (use "git add" and/or "git commit -a")');
      return res(L.join('\n'), { kind: 'status', say: 'status never changes anything. It compares your 3 areas and tells you where each file sits. Run it constantly.' });
    }
    case 'add': {
      const { f, pos, after } = parseArgs(rest);
      const paths = [...pos, ...(after || [])];
      if (!paths.length && !f.has('A') && !f.has('all') && !f.has('u')) return bad('Nothing specified, nothing added.\nhint: Maybe you wanted to say \'git add .\'?');
      const all = paths.includes('.') || f.has('A') || f.has('all') || f.has('u') || f.has('update');
      const targets = all ? union(st.wd, st.index) : paths;
      let n = 0;
      for (const p of targets) {
        if (!all && st.wd[p] === undefined && st.index[p] === undefined) return bad(`fatal: pathspec '${p}' did not match any files`);
        if ((f.has('u') || f.has('update')) && st.index[p] === undefined) continue;
        if (!all || !ignored(st, p) || st.index[p] !== undefined) {
          if (st.wd[p] === undefined) { if (st.index[p] !== undefined) { delete st.index[p]; n++; } } else if (st.index[p] !== st.wd[p]) { st.index[p] = st.wd[p]; n++; }
        }
        if (st.op?.conflicts?.includes(p)) st.op.conflicts = st.op.conflicts.filter((x) => x !== p);
      }
      return res('', { kind: 'add', say: n ? `${plural(n, 'file')} copied from the working directory into the STAGING area — a draft of your next commit.` : 'Nothing new to stage.' });
    }
    case 'commit': {
      const { f, v } = parseArgs(rest, ['m', 'message']);
      if (st.op?.conflicts?.length) return bad(`error: Committing is not possible because you have unmerged files.\nhint: Fix them up in the work tree, then use 'git add <file>'.`);
      if (f.has('a')) for (const p of Object.keys(st.index)) { if (st.wd[p] === undefined) delete st.index[p]; else st.index[p] = st.wd[p]; }
      const msg = v.m ?? v.message;
      if (st.op) {
        const m = msg ?? st.op.msg; const k = st.op.kind;
        const id = commitNow(st, m);
        return res(`[${st.head.branch || 'detached'} ${id}] ${m}`, { kind: 'commit', say: k === 'merge' ? 'Conflicts resolved! This commit has TWO parents — it ties both histories back together.' : `${k} finished and recorded as a new commit.` });
      }
      if (!msg && !f.has('amend')) return bad('Aborting commit due to empty commit message. (Use  git commit -m "message")');
      const same = JSON.stringify(st.index) === JSON.stringify(ht());
      if (same && !f.has('amend') && !f.has('allow-empty')) {
        const s = status(st);
        return bad(`On branch ${st.head.branch}\n${s.unstaged.length || s.untracked.length ? 'no changes added to commit (use "git add" and/or "git commit -a")' : 'nothing to commit, working tree clean'}`);
      }
      const old = ht(); const root = !tip;
      const id = commitNow(st, msg, { amend: f.has('amend') });
      const n = changedPaths(old, st.index).length;
      return res(`[${st.head.detached ? 'detached HEAD' : st.head.branch}${root ? ' (root-commit)' : ''} ${id}] ${st.commits[id].msg}\n ${plural(n, 'file')} changed`, { kind: 'commit', say: f.has('amend') ? 'Amend REPLACES the last commit with a new one (new hash!). Never amend something you already pushed.' : `A new snapshot ${id} was saved, and the branch label moved forward to point at it. Staging now matches the commit.` });
    }
    case 'diff': {
      const { f, pos } = parseArgs(rest);
      let a; let b;
      if (pos.length >= 2) { a = treeOf(st, resolve(st, pos[0])); b = treeOf(st, resolve(st, pos[1])); } else if (pos.length === 1 && pos[0].includes('..')) { const [x, y] = pos[0].split('..'); a = treeOf(st, resolve(st, x)); b = treeOf(st, resolve(st, y)); } else if (f.has('staged') || f.has('cached')) { a = ht(); b = st.index; } else if (pos.length === 1) { a = treeOf(st, resolve(st, pos[0])); b = st.wd; } else { a = {}; b = {}; for (const p of Object.keys(st.index)) { a[p] = st.index[p]; if (st.wd[p] !== undefined) b[p] = st.wd[p]; } }
      return res(treeDiff(a, b) || '(no differences)', { kind: 'diff', say: 'diff compares two snapshots and prints what changed. Plain "git diff" = working dir vs staging; --staged = staging vs last commit.' });
    }
    case 'log': {
      const { f, v, pos } = parseArgs(rest, ['n', 'max-count']);
      if (!tip && !f.has('all')) return bad('fatal: your current branch has no commits yet');
      const starts = f.has('all') ? [...Object.values(st.branches), ...Object.values(st.rt), tip] : pos.length ? [resolve(st, pos[0])] : [tip];
      if (starts.some((x) => !x)) return bad(`fatal: bad revision '${pos[0]}'`);
      let ids = logOrder(st, starts); const lim = +(v.n ?? v['max-count'] ?? 0); if (lim) ids = ids.slice(0, lim);
      const dec = decorations(st);
      const d = (id) => (dec[id] ? ` (${dec[id].join(', ')})` : '');
      if (f.has('oneline')) return res(ids.map((id) => `${f.has('graph') ? (st.commits[id].parents.length > 1 ? '*   ' : '* ') : ''}${id}${d(id)} ${st.commits[id].msg}`).join('\n'), { kind: 'log', say: 'log walks backwards through parent pointers, newest first. The graph above is the same data, drawn.' });
      return res(ids.map((id) => `commit ${id}${d(id)}\nAuthor: ${st.commits[id].author} <${st.commits[id].author}@example.com>\nDate:   ${when(st.commits[id].t)}\n\n    ${st.commits[id].msg}\n`).join('\n'), { kind: 'log' });
    }
    case 'show': {
      const id = resolve(st, rest.find((a) => !a.startsWith('-')) || 'HEAD');
      if (!id) return bad('fatal: bad revision');
      const c = st.commits[id];
      return res(`commit ${id}\nAuthor: ${c.author}\nDate:   ${when(c.t)}\n\n    ${c.msg}\n\n${treeDiff(treeOf(st, c.parents[0]), c.files)}`, { kind: 'log' });
    }
    case 'reflog': {
      if (!st.reflog.length) return res('(empty)');
      return res(st.reflog.map((r, i) => `${r.id} HEAD@{${i}}: ${r.text}`).join('\n'), { kind: 'log', say: 'The reflog is Git\'s safety net: every place HEAD has been, even commits no branch points to any more. Find the hash, then `git reset --hard <hash>` or `git branch rescue <hash>`.' });
    }
    case 'blame': {
      const f = rest.find((a) => !a.startsWith('-')); if (!f || ht()[f] === undefined) return bad(`fatal: no such path '${f}' in HEAD`);
      const lines = ht()[f].split('\n'); const chain = []; for (let c = tip; c; c = st.commits[c].parents[0]) chain.push(c);
      return res(lines.map((l, i) => { let who = chain[0]; for (const c of chain) { const ls = (st.commits[c].files[f] || '').split('\n'); if (ls.slice(0, i + 1).join('\n') === lines.slice(0, i + 1).join('\n')) who = c; else break; } return `${who} (${st.commits[who].author}) ${i + 1}) ${l}`; }).join('\n'), { kind: 'log', say: 'blame shows which commit last touched each line — great for answering "why is this here?" (not for assigning guilt).' });
    }
    case 'branch': {
      const { f, v, pos } = parseArgs(rest, ['m', 'u', 'set-upstream-to']);
      if (f.has('d') || f.has('D')) {
        for (const b of pos) {
          if (!st.branches[b]) return bad(`error: branch '${b}' not found.`);
          if (b === st.head.branch) return bad(`error: Cannot delete branch '${b}' checked out`);
          if (!f.has('D') && !ancestors(st, tip).has(st.branches[b])) return bad(`error: The branch '${b}' is not fully merged.\nIf you are sure you want to delete it, run 'git branch -D ${b}'.`);
          const id = st.branches[b]; delete st.branches[b]; delete st.tracking[b];
          return res(`Deleted branch ${b} (was ${id}).`, { kind: 'branch', say: 'Only the sticky-note label was removed. The commits stay in the object database until garbage-collected, so merged work is never lost.' });
        }
        return bad('error: branch name required');
      }
      if (f.has('m') || f.has('M')) { const [a, b2] = pos.length > 1 ? pos : [st.head.branch, pos[0]]; if (!st.branches[a]) return bad(`error: refname ${a} not found`); st.branches[b2] = st.branches[a]; delete st.branches[a]; if (st.head.branch === a) st.head.branch = b2; return res('', { kind: 'branch', say: `Branch renamed ${a} → ${b2}.` }); }
      if (v.u || v['set-upstream-to']) { const up = v.u || v['set-upstream-to']; if (!st.rt[up]) return bad(`error: the requested upstream branch '${up}' does not exist`); st.tracking[pos[0] || st.head.branch] = up; return res(`branch '${pos[0] || st.head.branch}' set up to track '${up}'.`, { kind: 'branch' }); }
      if (!pos.length) {
        const names = Object.keys(st.branches).sort();
        const L = names.map((b) => `${b === st.head.branch && !st.head.detached ? '* ' : '  '}${b}${f.has('v') || f.has('vv') ? ` ${st.branches[b]} ${st.commits[st.branches[b]].msg}` : ''}`);
        if (f.has('a') || f.has('r')) { const r = Object.keys(st.rt).sort().map((b) => `  remotes/${b}`); return res((f.has('r') ? r : [...L, ...r]).join('\n') || '(none)'); }
        if (st.head.detached) L.unshift(`* (HEAD detached at ${st.head.detached})`);
        return res(L.join('\n') || '(no branches yet — make a commit first)', { kind: 'branch', say: 'The * marks the branch HEAD is on. A branch is only a pointer.' });
      }
      if (!tip) return bad('fatal: not a valid object name: \'main\' (make a commit first)');
      if (st.branches[pos[0]]) return bad(`fatal: a branch named '${pos[0]}' already exists`);
      const at = pos[1] ? resolve(st, pos[1]) : tip; if (!at) return bad(`fatal: not a valid object name: '${pos[1]}'`);
      st.branches[pos[0]] = at;
      return res('', { kind: 'branch', say: `A new label "${pos[0]}" now points at ${at}. That is ALL a branch is: a 41-byte pointer. Creating one is instant and free. You are still on ${st.head.branch}.` });
    }
    case 'switch': case 'checkout': {
      const { f, pos, after } = parseArgs(rest);
      // checkout of files
      if (after || ((f.has('ours') || f.has('theirs')) && pos.length)) {
        const files = after || pos;
        for (const p of files) {
          if (f.has('ours') || f.has('theirs')) {
            const o = st.op; if (!o) return bad('error: no merge in progress');
            const ours = ht()[p]; const theirs = treeOf(st, o.parents[1] || o.parents[0])[p];
            const val = f.has('ours') ? ours : theirs; if (val === undefined) delete st.wd[p]; else st.wd[p] = val;
          } else { if (st.index[p] === undefined) return bad(`error: pathspec '${p}' did not match any file(s) known to git`); st.wd[p] = st.index[p]; }
        }
        return res('', { kind: 'restore', say: f.has('ours') ? 'Took OUR side of the conflict. Now `git add` it to mark it resolved.' : f.has('theirs') ? 'Took THEIR side of the conflict. Now `git add` it to mark it resolved.' : 'File restored from the staging area — your unstaged edits are gone for good.' });
      }
      if (sub === 'checkout' && !f.has('b') && !f.has('B') && pos.length === 1 && !st.branches[pos[0]] && !resolve(st, pos[0]) && st.index[pos[0]] !== undefined) { st.wd[pos[0]] = st.index[pos[0]]; return res('', { kind: 'restore', say: 'File restored from the staging area.' }); }
      const create = f.has('c') || f.has('b') || f.has('C') || f.has('B');
      const name = pos[0]; if (!name) return bad(`fatal: missing branch name`);
      if (create) {
        if (!tip) { st.head = { branch: name }; return res(`Switched to a new branch '${name}'`); }
        if (st.branches[name] && !f.has('C') && !f.has('B')) return bad(`fatal: a branch named '${name}' already exists`);
        const at = pos[1] ? resolve(st, pos[1]) : tip; if (!at) return bad(`fatal: invalid reference: ${pos[1]}`);
        if (at !== tip) { const e = moveToTree(st, treeOf(st, at), 'checkout'); if (e) return bad(e); }
        st.branches[name] = at; const from = st.head.branch || 'detached HEAD'; st.head = { branch: name };
        note(st, at, `checkout: moving from ${from} to ${name}`);
        return res(`Switched to a new branch '${name}'`, { kind: 'branch', say: `Created "${name}" and moved HEAD onto it — in one step. New commits now advance "${name}", leaving the old branch untouched.` });
      }
      let target = st.branches[name]; let detached = false;
      if (!target && st.rt[`origin/${name}`] && sub === 'switch' || (!target && st.rt[`origin/${name}`])) { target = st.rt[`origin/${name}`]; st.branches[name] = target; st.tracking[name] = `origin/${name}`; }
      else if (!target) { target = resolve(st, name); detached = true; }
      if (!target) return bad(sub === 'switch' ? `fatal: invalid reference: ${name}` : `error: pathspec '${name}' did not match any file(s) known to git`);
      if (detached && sub === 'switch' && !f.has('detach')) return bad(`fatal: a branch is expected, got commit '${name}'\nhint: If you want to detach HEAD at the commit, try again with the --detach option.`);
      const e = moveToTree(st, treeOf(st, target), 'checkout'); if (e) return bad(e);
      const from = st.head.branch || `detached ${st.head.detached}`;
      st.head = detached ? { detached: target } : { branch: name };
      note(st, target, `checkout: moving from ${from} to ${detached ? target : name}`);
      return res(detached ? `Note: switching to '${name}'.\n\nYou are in 'detached HEAD' state. Commits you make here belong to no branch!\nTo keep them:  git switch -c <new-branch-name>\nHEAD is now at ${target} ${st.commits[target].msg}` : `Switched to branch '${name}'`, { kind: 'checkout', say: detached ? 'HEAD now points straight at a commit instead of a branch. Great for looking around; anything you commit here can get lost unless you give it a branch.' : `HEAD moved to "${name}" and your files were rewritten to match that snapshot. Nothing was copied or lost — it is just a different pointer.` });
    }
    case 'restore': {
      const { f, v, pos, after } = parseArgs(rest, ['source', 's']);
      const files = [...pos, ...(after || [])]; if (!files.length) return bad('fatal: you must specify path(s) to restore');
      const src = v.source || v.s;
      for (const p0 of files) {
        const all = p0 === '.'; const ps = all ? union(st.wd, st.index, ht()) : [p0];
        for (const p of ps) {
          if (f.has('staged')) { const from = src ? treeOf(st, resolve(st, src)) : ht(); if (from[p] === undefined) delete st.index[p]; else st.index[p] = from[p]; }
          else { const from = src ? treeOf(st, resolve(st, src)) : st.index; if (from[p] === undefined) { if (st.index[p] !== undefined || src) delete st.wd[p]; } else st.wd[p] = from[p]; if (src) { /* wd only */ } }
        }
      }
      return res('', { kind: 'restore', say: f.has('staged') ? 'Unstaged: the file went back from the staging area to "modified in working dir". Your edits are still safe.' : 'Working copy overwritten from the staging area / commit. Uncommitted edits to that file are GONE — Git cannot bring them back.' });
    }
    case 'reset': {
      const { f, pos } = parseArgs(rest);
      const mode = f.has('hard') ? 'hard' : f.has('soft') ? 'soft' : 'mixed';
      const isRev = pos[0] && resolve(st, pos[0]) && st.index[pos[0]] === undefined && st.wd[pos[0]] === undefined;
      if (pos.length && !isRev || pos.length > 1) { const files = pos.filter((p) => p !== 'HEAD'); for (const p of files) { if (ht()[p] === undefined) delete st.index[p]; else st.index[p] = ht()[p]; } return res('', { kind: 'restore', say: 'Unstaged — same as git restore --staged. Your edits stay in the working directory.' }); }
      const target = resolve(st, pos[0] || 'HEAD'); if (!target) return bad(`fatal: ambiguous argument '${pos[0]}': unknown revision`);
      const old = tip;
      if (st.head.detached) st.head.detached = target; else st.branches[st.head.branch] = target;
      const nt = treeOf(st, target);
      if (mode !== 'soft') st.index = clone(nt);
      if (mode === 'hard') { st.wd = clone(nt); for (const p of Object.keys(st.wd)) if (st.index[p] === undefined) delete st.wd[p]; st.op = null; }
      note(st, target, `reset: moving to ${pos[0] || 'HEAD'}`);
      return res(mode === 'hard' ? `HEAD is now at ${target} ${st.commits[target].msg}` : '', { kind: 'reset', say: { soft: `SOFT: only the branch label moved back (${old} → ${target}). Staging and files untouched, so the undone work is sitting there ready to re-commit.`, mixed: 'MIXED (default): branch moved back AND staging reset. Your changes are still in the working directory, just unstaged.', hard: 'HARD: branch, staging AND files all rewound. Uncommitted work is destroyed. The old commits are only recoverable through `git reflog`.' }[mode] });
    }
    case 'revert': {
      const { f, pos } = parseArgs(rest);
      if (f.has('abort')) { if (!st.op) return bad('error: no revert in progress'); st.wd = clone(ht()); st.index = clone(ht()); st.op = null; return res('', { kind: 'reset' }); }
      const id = resolve(st, pos[0] || 'HEAD'); if (!id) return bad(`fatal: bad revision '${pos[0]}'`);
      const c = st.commits[id]; const msg = `Revert "${c.msg}"`;
      const r = applyThreeWay(st, { base: c.files, theirsTree: treeOf(st, c.parents[0]), kind: 'revert', parents: [tip], msg, on: 'HEAD', tn: `parent of ${id}`, verb: 'revert' });
      if (r.err) return bad(r.err);
      if (r.conflicts) return res(`CONFLICT in ${r.conflicts.join(', ')}\nerror: could not revert ${id}`, { kind: 'merge', say: 'Reverting hit later changes to the same lines. Fix the file, `git add` it, then `git commit`.' });
      if (f.has('no-commit') || f.has('n')) return res('', { kind: 'add' });
      const nid = commitNow(st, msg);
      return res(`[${st.head.branch} ${nid}] ${msg}`, { kind: 'commit', say: `Revert adds a NEW commit that undoes ${id}. History is preserved — which is why it is the safe way to undo something already pushed.` });
    }
    case 'cherry-pick': {
      const { f, pos } = parseArgs(rest);
      if (f.has('abort')) { st.wd = clone(ht()); st.index = clone(ht()); st.op = null; return res('', { kind: 'reset' }); }
      const id = resolve(st, pos[0]); if (!id) return bad(`fatal: bad revision '${pos[0]}'`);
      const c = st.commits[id];
      const r = applyThreeWay(st, { base: treeOf(st, c.parents[0]), theirsTree: c.files, kind: 'cherry-pick', parents: [tip], msg: c.msg, on: 'HEAD', tn: id, verb: 'cherry-pick' });
      if (r.err) return bad(r.err);
      if (r.conflicts) return res(`CONFLICT in ${r.conflicts.join(', ')}`, { kind: 'merge', say: 'Same-file conflict. Resolve it, `git add`, then `git commit`.' });
      const nid = commitNow(st, c.msg);
      return res(`[${st.head.branch} ${nid}] ${c.msg}`, { kind: 'commit', say: `Copied the change from ${id} onto your branch as a brand-new commit (${nid}). Same diff, different parent, different hash.` });
    }
    case 'merge': {
      const { f, v, pos } = parseArgs(rest, ['m']);
      if (f.has('abort')) { if (!st.op) return bad('fatal: There is no merge to abort'); st.wd = clone(ht()); st.index = clone(ht()); st.op = null; return res('', { kind: 'reset', say: 'Merge cancelled. Everything is exactly as it was before you typed git merge.' }); }
      if (st.op) return bad('error: You have not concluded your merge (MERGE_HEAD exists).\nhint: Please, commit your changes before merging.');
      const name = pos[0]; const target = resolve(st, name); if (!target) return bad(`merge: ${name} - not something we can merge`);
      if (!tip) return bad('fatal: no commits yet');
      if (ancestors(st, tip).has(target)) return res('Already up to date.', { kind: 'merge', say: 'Nothing to do: everything in that branch is already part of yours.' });
      const canFF = ancestors(st, target).has(tip);
      if (canFF && !f.has('no-ff') && !f.has('squash')) {
        const e = moveToTree(st, treeOf(st, target), 'merge'); if (e) return bad(e);
        if (st.head.detached) st.head.detached = target; else st.branches[st.head.branch] = target;
        note(st, target, `merge ${name}: Fast-forward`);
        return res(`Updating ${tip}..${target}\nFast-forward`, { kind: 'merge', say: 'FAST-FORWARD: your branch had no new commits of its own, so Git just slid the label forward. No merge commit needed.' });
      }
      const base = mergeBase(st, tip, target);
      const msg = v.m || `Merge branch '${name}' into ${st.head.branch || 'HEAD'}`;
      const r = applyThreeWay(st, { base: treeOf(st, base), theirsTree: treeOf(st, target), kind: 'merge', parents: f.has('squash') ? [tip] : [tip, target], msg, on: 'HEAD', tn: name, squash: f.has('squash') });
      if (r.err) return bad(r.err);
      if (r.conflicts) return res(`Auto-merging ${r.conflicts.join(', ')}\nCONFLICT (content): Merge conflict in ${r.conflicts.join(', ')}\nAutomatic merge failed; fix conflicts and then commit the result.`, { kind: 'merge', say: 'Both branches changed the same file differently, and Git refuses to guess. Open the file, choose the right content, `git add` it, then `git commit`.' });
      if (f.has('squash')) { st.op = null; return res('Squash commit -- not updating HEAD\nAutomatic merge went well; stopped before committing as requested', { kind: 'add', say: 'Squash staged the combined changes but made NO merge commit: run `git commit` to record them as ONE commit with a single parent.' }); }
      const nid = commitNow(st, msg);
      return res(`Merge made by the 'ort' strategy.\n[${st.head.branch} ${nid}] ${msg}`, { kind: 'merge', say: 'THREE-WAY MERGE: both branches had new work, so Git built a new commit with TWO parents that combines them. Both histories are preserved.' });
    }
    case 'rebase': {
      const { f, pos } = parseArgs(rest);
      if (f.has('i') || f.has('interactive')) return bad('Interactive rebase opens an editor, which this sandbox cannot show.\nUse the "Interactive rebase" widget in this lesson to see what pick / squash / reword / drop do.');
      if (f.has('abort')) return res('No rebase in progress (this sandbox rebases atomically).');
      const target = resolve(st, pos[0]); if (!target) return bad(`fatal: invalid upstream '${pos[0]}'`);
      if (!tip || st.head.detached) return bad('fatal: rebase needs a branch');
      if (ancestors(st, tip).has(target)) return res('Current branch is up to date.', { kind: 'merge' });
      if (ancestors(st, target).has(tip)) { const e = moveToTree(st, treeOf(st, target), 'rebase'); if (e) return bad(e); st.branches[st.head.branch] = target; return res(`Successfully rebased and updated refs/heads/${st.head.branch}. (fast-forward)`, { kind: 'merge', say: 'Your branch had nothing of its own, so rebasing = fast-forward.' }); }
      const mine = [...ancestors(st, tip)].filter((x) => !ancestors(st, target).has(x) && st.commits[x].parents.length < 2).sort((a, b) => st.commits[a].t - st.commits[b].t);
      let newTip = target; let tree = clone(treeOf(st, target));
      for (const c of mine) {
        const cm = st.commits[c]; const par = treeOf(st, cm.parents[0]);
        for (const p of changedPaths(par, cm.files)) {
          if (tree[p] !== par[p] && tree[p] !== cm.files[p]) return bad(`CONFLICT (content): Merge conflict in ${p}\nerror: could not apply ${c}... ${cm.msg}\nThis sandbox cannot pause a rebase halfway, so nothing was changed.\nIn real Git you would fix the file, then run: git add ${p} && git rebase --continue (or --abort).`);
          if (cm.files[p] === undefined) delete tree[p]; else tree[p] = cm.files[p];
        }
        newTip = mkCommit(st, { parents: [newTip], msg: cm.msg, files: tree, author: cm.author });
      }
      st.branches[st.head.branch] = newTip;
      st.wd = clone(tree); st.index = clone(tree);
      note(st, newTip, `rebase (finish): onto ${target}`);
      return res(`Successfully rebased and updated refs/heads/${st.head.branch}.`, { kind: 'rebase', say: `REBASE replayed your ${plural(mine.length, 'commit')} on top of ${pos[0]} as NEW commits (new hashes). The originals are now orphans (faded below). Result: a straight line, no merge commit. Never rebase commits others already have.` });
    }
    case 'stash': {
      const { f, v, pos } = parseArgs(rest, ['m', 'message']);
      const action = pos[0] || 'push';
      if (action === 'list') return res(st.stash.map((s, i) => `stash@{${i}}: On ${s.branch}: ${s.msg}`).join('\n') || '(no stashes)');
      if (action === 'clear') { st.stash = []; return res(''); }
      if (action === 'drop') { st.stash.shift(); return res('Dropped stash@{0}', { kind: 'stash' }); }
      if (action === 'pop' || action === 'apply') {
        const s = st.stash[0]; if (!s) return bad('No stash entries found.');
        const base = s.base;
        const moved = changedPaths(base, s.wd).filter((p) => ht()[p] !== base[p]);
        if (moved.length) return bad(`error: ${moved.join(', ')} changed on this branch since you stashed.\nReal Git would try a merge here; this sandbox only applies a stash when those files are unchanged.`);
        const clash = changedPaths(base, s.wd).filter((p) => st.wd[p] !== ht()[p]);
        if (clash.length) return bad(`error: Your local changes to the following files would be overwritten by merge:\n\t${clash.join('\n\t')}\nPlease commit your changes or stash them before you merge.`);
        for (const p of changedPaths(base, s.wd)) { if (s.wd[p] === undefined) delete st.wd[p]; else st.wd[p] = s.wd[p]; }
        if (f.has('index')) st.index = { ...st.index, ...clone(s.index) };
        if (action === 'pop') st.stash.shift();
        return res(`${action === 'pop' ? 'Dropped stash@{0}' : 'Applied stash@{0}'}`, { kind: 'stash', say: 'Your parked changes are back in the working directory (unstaged), ready to continue.' });
      }
      const s = status(st); const dirty = s.staged.length || s.unstaged.length || (f.has('u') && s.untracked.length);
      if (!dirty) return bad('No local changes to save');
      const entry = { branch: st.head.branch || 'detached', msg: v.m || v.message || `WIP on ${st.head.branch}: ${tip} ${st.commits[tip]?.msg || ''}`, wd: clone(st.wd), index: clone(st.index), base: clone(ht()) };
      st.stash.unshift(entry);
      const keep = {}; if (!f.has('u')) for (const p of s.untracked) keep[p] = st.wd[p];
      st.wd = { ...clone(ht()), ...keep }; st.index = clone(ht());
      return res(`Saved working directory and index state ${entry.msg}`, { kind: 'stash', say: 'Your half-done work was put on a shelf (the stash) and the working directory is clean again. Free to switch branches; `git stash pop` brings it back.' });
    }
    case 'tag': {
      const { f, v, pos } = parseArgs(rest, ['m']);
      if (f.has('d')) { delete st.tags[pos[0]]; return res(`Deleted tag '${pos[0]}'`); }
      if (!pos.length) return res(Object.keys(st.tags).sort().join('\n') || '(no tags)');
      if (st.tags[pos[0]]) return bad(`fatal: tag '${pos[0]}' already exists`);
      const id = pos[1] ? resolve(st, pos[1]) : tip; if (!id) return bad('fatal: Failed to resolve');
      st.tags[pos[0]] = { id, msg: v.m || null };
      return res('', { kind: 'branch', say: `Tag "${pos[0]}" is a permanent label on ${id}. Unlike a branch it never moves — perfect for releases like v1.0.${f.has('a') || v.m ? ' (Annotated tags also store who/when/why.)' : ''}` });
    }
    case 'describe': { let c = tip; let n = 0; const byId = Object.fromEntries(Object.entries(st.tags).map(([k, x]) => [x.id, k])); while (c && !byId[c]) { c = st.commits[c].parents[0]; n++; } return c ? res(n ? `${byId[c]}-${n}-g${tip}` : byId[c]) : bad('fatal: No names found, cannot describe anything.'); }
    case 'mv': { const [a, b] = rest; if (st.wd[a] === undefined) return bad(`fatal: bad source, source=${a}`); st.wd[b] = st.wd[a]; delete st.wd[a]; st.index[b] = st.index[a] ?? st.wd[b]; delete st.index[a]; return res('', { kind: 'add', say: 'Rename recorded. Git does not store renames; it detects them by comparing contents.' }); }
    case 'clean': { const { f } = parseArgs(rest); const u = status(st).untracked; if (f.has('n')) return res(u.map((p) => `Would remove ${p}`).join('\n') || ''); if (!f.has('f')) return bad('fatal: clean.requireForce is true; use -f (or -n for a dry run)'); u.forEach((p) => delete st.wd[p]); return res(u.map((p) => `Removing ${p}`).join('\n'), { kind: 'restore', say: 'Untracked files deleted permanently — they were never in Git, so nothing can bring them back.' }); }
    case 'config': { const { f, pos } = parseArgs(rest); if (f.has('list') || f.has('l')) return res(Object.entries(st.config).map(([k, v]) => `${k}=${v}`).join('\n') || '(nothing set)'); if (pos.length === 2) { st.config[pos[0]] = pos[1]; return res('', { say: `Saved ${pos[0]}. Config has 3 levels: --system, --global (~/.gitconfig), and local (.git/config); the most specific wins.` }); } return res(st.config[pos[0]] || ''); }
    case 'remote': {
      const { f, pos } = parseArgs(rest);
      if (pos[0] === 'add') { st.remote = { name: pos[1], url: pos[2], branches: {} }; return res('', { kind: 'fetch', say: `"${pos[1]}" is just a nickname for the URL ${pos[2]}.` }); }
      if (!st.remote) return res('');
      return res(f.has('v') ? `${st.remote.name}\t${st.remote.url} (fetch)\n${st.remote.name}\t${st.remote.url} (push)` : st.remote.name);
    }
    case 'fetch': case 'pull': {
      if (!st.remote) return bad("fatal: no remote repository configured. Use 'git remote add origin <url>'.");
      const { f, pos } = parseArgs(rest); const L = [];
      for (const [b, id] of Object.entries(st.remote.branches)) { if (st.rt[`origin/${b}`] !== id) L.push(` ${st.rt[`origin/${b}`] ? '   ' + st.rt[`origin/${b}`] + '..' + id : ' * [new branch]'}  ${b} -> origin/${b}`); st.rt[`origin/${b}`] = id; }
      const fetched = L.length ? `From ${st.remote.url}\n${L.join('\n')}` : '';
      if (sub === 'fetch') return res(fetched, { kind: 'fetch', say: 'FETCH downloaded new commits and moved the origin/* bookmarks, but touched NONE of your branches or files. Safe to run any time. Inspect first, merge when ready.' });
      const up = st.tracking[st.head.branch] || (pos[1] ? `origin/${pos[1]}` : null);
      if (!up || !st.rt[up]) return bad(`${fetched}\nThere is no tracking information for the current branch.\n    git branch --set-upstream-to=origin/<branch> ${st.head.branch}`);
      const target = st.rt[up];
      if (ancestors(st, tip).has(target)) return res(`${fetched}\nAlready up to date.`, { kind: 'fetch' });
      if (f.has('rebase') || f.has('r')) {
        const r = run(st, `git rebase ${up}`); if (r.err) return bad(r.out); r.out = `${fetched ? fetched + '\n' : ''}${r.out}`; r.say = 'PULL --REBASE = fetch + rebase: your local commits were replayed on top of the teammate\'s work. Linear history, no merge bubble.'; return r;
      }
      const r = run(st, `git merge ${up}`); if (r.err) return bad(r.out);
      r.out = `${fetched ? fetched + '\n' : ''}${r.out}`; r.say = `PULL = FETCH + MERGE. ${r.say || ''}`; r.kind = 'pull'; return r;
    }
    case 'push': {
      const { f, pos } = parseArgs(rest);
      if (!st.remote) return bad("fatal: no configured push destination.\nAdd one:  git remote add origin <url>");
      if (f.has('delete') || f.has('d')) { delete st.remote.branches[pos[1]]; delete st.rt[`origin/${pos[1]}`]; return res(` - [deleted]  ${pos[1]}`, { kind: 'push' }); }
      if (f.has('tags')) return res('Everything up-to-date (tags pushed)');
      let b = st.head.branch;
      if (pos[1]) b = pos[1].includes(':') ? pos[1].split(':')[0] : pos[1];
      if (pos[0] && !pos[1] && st.tags[pos[0]]) return res(` * [new tag]  ${pos[0]} -> ${pos[0]}`, { kind: 'push', say: 'Tags are not pushed by default; you must push them explicitly.' });
      if (pos[0] && !pos[1] && pos[0] !== st.remote.name) b = pos[0];
      if (!st.branches[b]) return bad(`error: src refspec ${b} does not match any`);
      if (!pos.length && !st.tracking[b] && !f.has('u') && !f.has('set-upstream')) return bad(`fatal: The current branch ${b} has no upstream branch.\nTo push the current branch and set the remote as upstream, use\n\n    git push --set-upstream origin ${b}`);
      const local = st.branches[b]; const remoteTip = st.remote.branches[b];
      if (remoteTip && remoteTip !== local && !ancestors(st, local).has(remoteTip)) {
        const known = st.rt[`origin/${b}`] === remoteTip;
        if (f.has('force-with-lease') && !known) return bad(` ! [rejected]  ${b} -> ${b} (stale info)\nerror: failed to push — the remote has commits you have not seen (that is exactly what --force-with-lease protects against).`);
        if (!f.has('force') && !f.has('f') && !f.has('force-with-lease')) return bad(` ! [rejected]        ${b} -> ${b} (${known ? 'non-fast-forward' : 'fetch first'})\nerror: failed to push some refs\nhint: Updates were rejected because the remote contains work that you do not have locally.\nhint: Integrate it first: git pull  (or: git pull --rebase)`);
      }
      if (remoteTip === local) return res('Everything up-to-date', { kind: 'push', say: 'Nothing to upload: the remote already has your latest commit.' });
      st.remote.branches[b] = local; st.rt[`origin/${b}`] = local;
      if (f.has('u') || f.has('set-upstream')) st.tracking[b] = `origin/${b}`;
      return res(`To ${st.remote.url}\n ${remoteTip ? `${remoteTip}..${local}` : ' * [new branch]'}  ${b} -> ${b}`, { kind: 'push', say: `PUSH uploaded your commits and moved the remote's ${b} label to ${local}. Teammates can now fetch them.${f.has('force') || f.has('f') ? ' (--force overwrote remote history — dangerous on shared branches.)' : ''}` });
    }
    default:
      if (NOT_SIMULATED.includes(sub)) return res(`ℹ️  "git ${sub}" is covered in the lesson, but this sandbox does not simulate it.`);
      return bad(`git: '${sub}' is not a git command. See 'git --help'.`);
  }
}

/* run a list of commands silently (used to build lab starting states) */
export function script(state, cmds) {
  let s = state;
  for (const c of cmds) { const r = run(s, c); if (r.err) throw new Error(`setup failed on "${c}": ${r.out}`); s = r.state; }
  return s;
}
export const SUPPORTED = ['init', 'clone', 'status', 'add', 'commit', 'diff', 'log', 'show', 'reflog', 'blame', 'branch', 'switch', 'checkout', 'restore', 'reset', 'revert', 'cherry-pick', 'merge', 'rebase', 'stash', 'tag', 'describe', 'mv', 'clean', 'config', 'remote', 'fetch', 'pull', 'push'];
