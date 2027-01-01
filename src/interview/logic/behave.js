/* Simple, explainable text checks for the STAR builder */
export const words = (t) => (t.trim() ? t.trim().split(/\s+/).length : 0);
export function starCheck(p) {
  const n = { s: words(p.s), t: words(p.t), a: words(p.a), r: words(p.r) }; const total = n.s + n.t + n.a + n.r;
  const act = `${p.t} ${p.a}`;
  const i = (act.match(/\b(I|I['’](m|d|ve|ll)|my|My|me|myself)\b/g) || []).length; const we = (act.match(/\b(we|We|our|Our|us)\b/g) || []).length;
  const checks = [
    { ok: total >= 150 && total <= 330, t: total < 150 ? 'Too short: add decisions and reasons' : total > 330 ? 'Too long: cut the background first' : 'Good length for about two minutes' },
    { ok: total > 0 && n.a / total >= 0.45, t: 'The Action is about half of the story or more' },
    { ok: total > 0 && (n.s + n.t) / total <= 0.35, t: 'Situation and Task together stay under a third' },
    { ok: i > we, t: `You say “I” (${i}) more often than “we” (${we}) in Task and Action` },
    { ok: /\b(because|since|so that|instead|decided|chose|rather than)\b/i.test(p.a), t: 'The Action gives a reason (because, decided, instead…)' },
    { ok: /\d/.test(p.r), t: 'The Result has a number, if you honestly have one' },
  ];
  return { n, total, seconds: Math.round((total / 140) * 60), i, we, checks };
}
