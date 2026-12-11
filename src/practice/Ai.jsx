import { useRef, useState } from 'react';
import { PROBLEMS } from '../problems/content.js';
import { rich } from '../learn/parts.jsx';

const LEVELS = ['SDE-1', 'SDE-2', 'Senior', 'Staff+'];
const ERRORS = {
  not_configured: 'The AI interviewer is not enabled on this deployment. The site owner needs to set ANTHROPIC_API_KEY in the hosting environment (see the setup note below).',
  rate_limited: 'You are going a bit fast. Wait a few minutes and try again.',
  daily_cap: 'The daily limit for the AI interviewer has been reached. Try again tomorrow.',
  too_long: 'This conversation is too long. Start a new interview.',
};

export default function Ai() {
  const [pid, setPid] = useState(PROBLEMS[0].id);
  const [level, setLevel] = useState('Senior');
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const [graded, setGraded] = useState(false);
  const end = useRef(null);
  const p = PROBLEMS.find((x) => x.id === pid);

  const call = async (messages, grade) => {
    setBusy(true); setErr(null);
    try {
      const r = await fetch('/api/mock', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ topic: p.title, brief: p.prompt, level, messages, grade }) });
      const data = await r.json().catch(() => ({}));
      if (!r.ok || typeof data.reply !== 'string') throw new Error(data.error || (r.status === 404 || r.ok ? 'not_configured' : 'upstream_error'));
      setMsgs([...messages, { role: 'assistant', content: data.reply }]);
      if (grade) setGraded(true);
      setTimeout(() => end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }), 50);
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  const begin = () => { setMsgs([]); setGraded(false); call([{ role: 'user', content: 'Please begin the interview.' }], false); };
  const send = () => { if (!text.trim() || busy) return; const m = [...msgs, { role: 'user', content: text.trim() }]; setMsgs(m); setText(''); call(m, false); };
  const started = msgs.length > 0;

  return (
    <div className="px-card">
      <h3>AI mock interviewer</h3>
      <p className="ln-note">An AI interviewer asks follow-ups, pushes back on vague answers and finishes with a scorecard. Your messages are sent to an AI service to generate replies; do not include personal or confidential information.</p>
      {!started && (
        <>
          <label className="ln-field"><b>Problem</b><select value={pid} onChange={(e) => setPid(e.target.value)}>{PROBLEMS.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select></label>
          <div className="ln-pills">{LEVELS.map((l) => <button key={l} className={level === l ? 'on' : ''} onClick={() => setLevel(l)}>{l}</button>)}</div>
          <button className="btn primary" onClick={begin} disabled={busy}>{busy ? 'Starting…' : 'Start interview'}</button>
        </>
      )}
      {started && (
        <div className="px-chat" aria-live="polite">
          {msgs.filter((m, i) => !(i === 0 && m.role === 'user' && m.content === 'Please begin the interview.')).map((m, i) => <div key={i} className={`msg ${m.role}`}><small>{m.role === 'user' ? 'You' : 'Interviewer'}</small>{m.content.split('\n').map((l, j) => <p key={j}>{rich(l)}</p>)}</div>)}
          {busy && <div className="msg assistant"><small>Interviewer</small><p>Thinking…</p></div>}
          <div ref={end} />
        </div>
      )}
      {err && <p className="px-why no" role="alert">{ERRORS[err] || 'Something went wrong. Please try again.'}</p>}
      {started && !graded && (
        <>
          <textarea className="px-input" rows={4} maxLength={3000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Type your answer. Ctrl+Enter to send." onKeyDown={(e) => e.key === 'Enter' && (e.ctrlKey || e.metaKey) && send()} aria-label="Your answer" />
          <div className="px-actions"><button className="btn primary" onClick={send} disabled={busy || !text.trim()}>Send</button><button className="btn" onClick={() => call([...msgs, { role: 'user', content: 'I would like to finish now. Please grade my interview.' }], true)} disabled={busy || msgs.length < 3}>End and grade me</button><button className="btn" onClick={() => { setMsgs([]); setErr(null); }}>Restart</button></div>
        </>
      )}
      {graded && <div className="px-actions"><button className="btn primary" onClick={() => { setMsgs([]); setGraded(false); }}>New interview</button></div>}
      <details className="px-details"><summary>Setup for the site owner</summary>
        <p>The interviewer runs as a serverless function (<code>api/mock.js</code>). In the Vercel project settings add <code>ANTHROPIC_API_KEY</code>. Optional: <code>MOCK_MODEL</code> and <code>MOCK_DAILY_CAP</code> (requests per instance per day, default 300). The function limits each visitor to 24 requests per 10 minutes and caps message size. Without a key this page shows a notice and everything else keeps working.</p></details>
    </div>
  );
}
