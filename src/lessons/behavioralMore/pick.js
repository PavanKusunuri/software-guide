/* Chooses the next question: first those that went badly, then new ones, then the oldest good one.
   log: { [question]: { ok: boolean, at: number } } */
export function nextQuestion(list, log, current, rand = Math.random) {
  const pool = list.length > 1 ? list.filter((x) => x.q !== current) : list;
  const any = (xs) => xs[Math.floor(rand() * xs.length)];
  const again = pool.filter((x) => log[x.q] && !log[x.q].ok);
  const fresh = pool.filter((x) => !log[x.q]);
  // Two of three times repeat a weak one, so new questions still appear.
  if (again.length && (!fresh.length || rand() < 0.66)) return any(again);
  if (fresh.length) return any(fresh);
  return [...pool].sort((a, b) => log[a.q].at - log[b.q].at)[0];
}

/** Feedback on the length of a spoken answer, in seconds. */
export const timing = (s) => (s < 45 ? 'Short. What exactly did you do, and what came of it?' : s <= 150 ? 'Good length.' : 'Long. Cut the background first.');
export const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
