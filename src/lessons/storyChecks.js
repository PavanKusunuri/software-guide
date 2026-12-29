/* Checks a saved story the way an interviewer hears it. Lengths follow the story bank's own advice: 150 to 250 words. */
const count = (s, re) => ((s || '').match(re) || []).length;
const len = (s) => count(s, /\S+/g);
const NUMBER = /\d|\b(two|three|four|five|six|seven|eight|nine|ten|twenty|fifty|hundred|thousand|million|half|twice)\b/i;

export function storyChecks({ s = '', t = '', a = '', r = '' }) {
  const total = len(s) + len(t) + len(a) + len(r);
  const i = count(a, /\bI\b/g); const we = count(a, /\b(we|our|us)\b/gi);
  return [
    { t: 'Setup is under a third', ok: total > 0 && (len(s) + len(t)) / total <= 0.34, fix: 'Two sentences of context are enough.' },
    { t: 'Action is at least 40%', ok: total > 0 && len(a) / total >= 0.4, fix: 'Describe your decisions step by step.' },
    { t: '“I” more often than “we”', ok: i > we, fix: 'Say what you did yourself.' },
    { t: 'The result has a number', ok: NUMBER.test(r), fix: 'Add a before and after. An honest estimate is fine.' },
    { t: 'Between 1 and 2 minutes to say', ok: total >= 140 && total <= 280, fix: total < 140 ? 'Add what you decided and why.' : 'Cut the background first.' },
  ];
}
