/* The parts of the React Machine Coding demos that are plain functions, kept here so tests can check them. */

/* ---------- tag input ---------- */
export function addTags(tags, raw, max = 6) {
  const out = [...tags];
  const rejected = [];
  for (const piece of raw.split(',')) {
    const t = piece.trim();
    if (!t) continue;
    if (out.some((x) => x.toLowerCase() === t.toLowerCase())) rejected.push(`“${t}” is already there`);
    else if (out.length >= max) rejected.push(`“${t}” is over the limit of ${max}`);
    else out.push(t);
  }
  return { tags: out, rejected };
}

/* ---------- kanban ---------- */
/* Each card carries a version. A rollback only applies if nobody moved the card again in the meantime. */
export function moveCard(cards, id, to) {
  return cards.map((c) => (c.id === id ? { ...c, col: to, v: c.v + 1 } : c));
}
export function rollbackCard(cards, id, from, version) {
  return cards.map((c) => (c.id === id && c.v === version ? { ...c, col: from } : c));
}

/* ---------- file explorer ---------- */
/* A node is { id, name, children? }. Only folders have `children`. Updates copy the path to the changed node only. */
export function insertNode(nodes, parentId, child) {
  if (parentId === null) return sortNodes([...nodes, child]);
  let changed = false;
  const out = nodes.map((n) => {
    if (!n.children) return n;
    const next = n.id === parentId ? sortNodes([...n.children, child]) : insertNode(n.children, parentId, child);
    if (next === n.children) return n;
    changed = true;
    return { ...n, children: next };
  });
  return changed ? out : nodes;
}

export function removeNode(nodes, id) {
  let changed = false;
  const out = [];
  for (const n of nodes) {
    if (n.id === id) { changed = true; continue; }
    if (n.children) {
      const next = removeNode(n.children, id);
      if (next !== n.children) { changed = true; out.push({ ...n, children: next }); continue; }
    }
    out.push(n);
  }
  return changed ? out : nodes;
}

/* folders first, then by name */
export const sortNodes = (nodes) => [...nodes].sort((a, b) => Boolean(b.children) - Boolean(a.children) || a.name.localeCompare(b.name));

/* The rows you can see, top to bottom: what arrow keys move through. */
export function visibleRows(nodes, open, depth = 0, parent = null, out = []) {
  for (const n of nodes) {
    out.push({ node: n, depth, parent });
    if (n.children && open.has(n.id)) visibleRows(n.children, open, depth + 1, n.id, out);
  }
  return out;
}

/* ---------- virtual DOM ---------- */
export const h = (type, props, ...children) => ({ type, props: props || {}, children: children.flat() });

const keyOf = (node, i) => (typeof node === 'object' && node.props.key !== undefined ? `k:${node.props.key}` : `i:${i}`);
const label = (node) => (typeof node === 'string' ? `"${node}"` : `<${node.type}${node.props.key !== undefined ? ` key=${node.props.key}` : ''}>`);

/* Lists the DOM operations needed to turn `prev` into `next`. Children are matched by key, or by position without one. */
export function diff(prev, next, path = 'root', ops = []) {
  if (typeof prev === 'string' || typeof next === 'string') {
    if (prev !== next) {
      if (typeof prev === 'string' && typeof next === 'string') ops.push({ op: 'TEXT', path, text: `"${prev}" becomes "${next}"` });
      else ops.push({ op: 'REPLACE', path, text: `${label(prev)} becomes ${label(next)}` });
    }
    return ops;
  }
  if (prev.type !== next.type) {
    ops.push({ op: 'REPLACE', path, text: `${label(prev)} becomes ${label(next)}, and its children are rebuilt` });
    return ops;
  }
  for (const k of new Set([...Object.keys(prev.props), ...Object.keys(next.props)])) {
    if (k === 'key' || prev.props[k] === next.props[k]) continue;
    ops.push({ op: 'PROPS', path, text: k in next.props ? `set ${k}="${next.props[k]}"` : `remove ${k}` });
  }
  const before = new Map(prev.children.map((c, i) => [keyOf(c, i), { node: c, i }]));
  let lastKept = -1;
  next.children.forEach((child, i) => {
    const key = keyOf(child, i);
    const old = before.get(key);
    const at = `${path} > ${i}`;
    if (!old) { ops.push({ op: 'CREATE', path: at, text: label(child) }); return; }
    before.delete(key);
    if (old.i < lastKept) ops.push({ op: 'MOVE', path: at, text: `${label(child)} from position ${old.i}` });
    else lastKept = old.i;
    diff(old.node, child, at, ops);
  });
  for (const { node, i } of before.values()) ops.push({ op: 'REMOVE', path: `${path} > ${i}`, text: label(node) });
  return ops;
}
