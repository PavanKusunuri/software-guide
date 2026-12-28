import { useEffect, useState } from 'react';

const PARTS = [
  { id: 's', label: 'Situation', hint: 'What was the system, and what was going wrong?' },
  { id: 't', label: 'Task', hint: 'What were you responsible for?' },
  { id: 'a', label: 'Action', hint: 'What did you check, choose and do? Why?', rows: 5 },
  { id: 'r', label: 'Result', hint: 'What changed? Use a number only if you measured it.' },
  { id: 'l', label: 'Lesson', hint: 'What do you do differently now?' },
];
const WORDS_PER_MINUTE = 130; // comfortable speaking pace
const words = (s) => (s ?? '').trim().split(/\s+/).filter(Boolean).length;

function load(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    return saved && typeof saved === 'object' ? saved : {};
  } catch { return {}; }
}

function advice(story, total) {
  if (!total) return 'Start with the Action. It is the part they care about most.';
  const empty = PARTS.filter((p) => !words(story[p.id])).map((p) => p.label);
  if (empty.length) return `Still empty: ${empty.join(', ')}.`;
  if (total > WORDS_PER_MINUTE * 2.5) return 'This is long. Cut the Situation first, then practise it out loud.';
  if (words(story.a) < total * 0.4) return 'Your Action is short compared with the rest. Add what you checked and why you chose that fix.';
  return 'Good shape. Now tell it out loud, without reading.';
}

export default function StoryBuilder({ id }) {
  const key = `interview-story-${id}`;
  const [story, setStory] = useState(() => load(key));
  const [copied, setCopied] = useState(false);

  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(story)); } catch { /* storage may be blocked */ } }, [key, story]);

  const total = PARTS.reduce((n, p) => n + words(story[p.id]), 0);
  const seconds = Math.round((total / WORDS_PER_MINUTE) * 60);
  const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

  const copy = async () => {
    const text = PARTS.filter((p) => words(story[p.id])).map((p) => `${p.label}\n${story[p.id].trim()}`).join('\n\n');
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1400); } catch { /* ignore */ }
  };

  return (
    <div className="pbl-demo iv-story">
      {PARTS.map((p) => (
        <label key={p.id}>
          <b>{p.label}</b>
          <textarea rows={p.rows ?? 2} value={story[p.id] ?? ''} placeholder={p.hint} onChange={(e) => setStory({ ...story, [p.id]: e.target.value })} />
        </label>
      ))}
      <div className="iv-story-foot">
        <p><b>About {time} spoken</b> · {total} words · aim for 1:30 to 2:00</p>
        <p>{advice(story, total)}</p>
        <button className="btn small" onClick={copy} disabled={!total}>{copied ? '✓ Copied' : 'Copy story'}</button>
      </div>
      <p className="iv-private">Your text stays in this browser. It is not sent anywhere.</p>
    </div>
  );
}
