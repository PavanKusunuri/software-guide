/* The search index: loaded on demand, when search opens or a lesson title is needed. */
import { INDEX } from 'virtual:site-index';

export { INDEX };
export const byKey = Object.fromEntries(INDEX.map((i) => [i.key, i]));

/* ---------- search ---------- */
const tokenise = (q) => q.toLowerCase().split(/[^a-z0-9+#.]+/).filter(Boolean);

export function search(query, limit = 40) {
  const tokens = tokenise(query);
  if (!tokens.length) return [];
  const out = [];
  for (const it of INDEX) {
    const title = it.title.toLowerCase();
    const words = title.split(/[^a-z0-9+#.]+/);
    let score = 0;
    let ok = true;
    for (const t of tokens) {
      let s = 0;
      if (title === t) s = 12;
      else if (title.startsWith(t)) s = 9;
      else if (words.some((w) => w.startsWith(t))) s = 7;
      else if (title.includes(t)) s = 5;
      else if (it.keywords.includes(t)) s = 3;
      else if (it.sub.toLowerCase().includes(t)) s = 1;
      if (!s) { ok = false; break; }
      score += s;
    }
    if (ok) out.push({ it, score: score - title.length * 0.01 });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, limit).map((x) => x.it);
}
