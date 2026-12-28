/* Checks a STAR story the way an interviewer listens to it. Pure functions, no React. */
export const PARTS = ['s', 't', 'a', 'r'];
const words = (x) => (x || '').trim().split(/\s+/).filter(Boolean);
const count = (x, re) => ((x || '').match(re) || []).length;
const VAGUE = /\b(a lot|very|many|some|stuff|things|various|kind of|sort of|basically|significantly|improved a bit|better)\b/gi;
export const WPM = 140;

export function analyse(st) {
  const n = Object.fromEntries(PARTS.map((p) => [p, words(st[p]).length])); const total = PARTS.reduce((a, p) => a + n[p], 0);
  const sec = Math.round((total / WPM) * 60); const all = PARTS.map((p) => st[p] || '').join(' ');
  const i = count(st.a, /\b(I|I'm|I’m|I'd|I’d|I've|I’ve|my)\b/g); const we = count(st.a, /\b(we|our|us|we're|we’re|we'd|we’d)\b/gi);
  const nums = count(st.r, /\d+|\b(two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|thirty|fifty|hundred|thousand|million|half|twice)\b/gi); const vague = [...new Set((all.match(VAGUE) || []).map((v) => v.toLowerCase()))];
  const share = total ? n.a / total : 0; const setup = total ? (n.s + n.t) / total : 0;
  const checks = [
    ['All four parts are filled', PARTS.every((p) => n[p] >= 5), 'Write at least one full sentence for each part.'],
    ['Takes 75 seconds to 3 minutes', sec >= 75 && sec <= 180, sec < 75 ? 'Too short. Add what you decided and why.' : 'Too long. Cut the background first.'],
    ['Setup is under a third', total > 0 && setup <= 0.34, 'Situation and task are too long. Two or three sentences are enough.'],
    ['Action is at least half', share >= 0.5, 'Action is where you are judged. Describe your decisions step by step.'],
    ['“I” more often than “we”', i > we, 'The interviewer is hiring you, not your team. Say what you did yourself.'],
    ['Result contains a number', nums > 0, 'Add a before and after: time, money, errors, users. An honest estimate is fine if you say so.'],
    ['Says what you learned', words(st.l).length >= 5, 'Add one sentence on what you do differently now.'],
    ['Concrete words', total > 0 && vague.length <= 1, `Replace vague words: ${vague.join(', ')}.`],
  ].map(([t, ok, fix]) => ({ t, ok: !!ok, fix }));
  return { n, total, sec, share, i, we, checks, score: checks.filter((c) => c.ok).length };
}
