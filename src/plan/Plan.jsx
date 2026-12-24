import { useMemo, useState } from 'react';
import Hero from '../components/Hero.jsx';
import { open } from '../nav.js';
import { quizDone, readTicks, saveTicks } from '../progress.js';
import { buildPlan, addDays, daysBetween, today } from './plan.js';
import { SECTION, linkTo } from './topics.js';
import '../playbook/playbook.css';
import './plan.css';

const KEY = 'scalelab.plan';
const ROLES = [['full', 'Full-stack'], ['front', 'Frontend'], ['back', 'Backend']];
const LEVELS = [['junior', '0–2 years'], ['mid', '3–5 years'], ['senior', '6+ years']];
const HOURS = [[1, '1 h'], [2, '2 h'], [3, '3 h'], [4, '4 h']];
const DATE = /^\d{4}-\d\d-\d\d$/;
const has = (list, v) => list.some(([x]) => x === v);
const load = () => {
  try {
    const p = JSON.parse(localStorage.getItem(KEY));
    return has(ROLES, p.role) && has(LEVELS, p.level) && has(HOURS, p.hours) && DATE.test(p.date) && DATE.test(p.start) && Array.isArray(p.skip) ? p : null;
  } catch { return null; }
};
const store = (p) => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* ignore */ } };
const nice = (d) => new Date(`${d}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
const mins = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

function Pick({ label, options, value, onChange }) {
  return <fieldset className="pl-pick"><legend>{label}</legend><div className="pb-seg">{options.map(([v, l]) => <button type="button" key={v} className={v === value ? 'on' : ''} aria-pressed={v === value} onClick={() => onChange(v)}>{l}</button>)}</div></fieldset>;
}

function Setup({ initial, now, onSave, onCancel }) {
  const [f, setF] = useState(() => ({ role: 'full', level: 'mid', hours: 2, date: addDays(now, 14), ...initial }));
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const ok = DATE.test(f.date) && f.date > now;
  return (
    <form className="pl-setup" onSubmit={(e) => { e.preventDefault(); if (ok) onSave(f); }}>
      <Pick label="Role" options={ROLES} value={f.role} onChange={set('role')} />
      <Pick label="Experience" options={LEVELS} value={f.level} onChange={set('level')} />
      <Pick label="Time per day" options={HOURS} value={f.hours} onChange={set('hours')} />
      <label className="pl-pick">Interview date<input type="date" className="pl-date" required min={addDays(now, 1)} value={f.date} onChange={(e) => set('date')(e.target.value)} />{!ok && <small>Choose a date after today.</small>}</label>
      <div className="pb-row"><button className="pb-btn primary" disabled={!ok}>{initial ? 'Update my plan' : 'Make my plan'}</button>{onCancel && <button type="button" className="pb-btn" onClick={onCancel}>Cancel</button>}</div>
    </form>
  );
}

function Topic({ t, quiz, ticked, toggle }) {
  const done = quiz || ticked; const link = linkTo(t); const s = SECTION[t.ep];
  return (
    <li className={done ? 'done' : ''}>
      <input type="checkbox" checked={done} disabled={quiz} onChange={() => toggle(t.key)} aria-label={`${t.name} done`} title={quiz ? 'Quiz passed' : undefined} />
      <span className="pl-name">{link ? <button onClick={() => open(link)}>{t.name}</button> : <b>{t.name}</b>}<small>{s.icon} {s.label} · {t.min} min{t.p === 1 ? ' · must know' : ''}</small></span>
    </li>
  );
}

export default function Plan() {
  const now = today();
  const [prefs, setPrefs] = useState(load);
  const [edit, setEdit] = useState(false);
  const [ticks, setTicks] = useState(readTicks);
  const [quiz] = useState(quizDone);
  const plan = useMemo(() => prefs && buildPlan(prefs), [prefs]);
  const isDone = (t) => quiz.has(t.key) || ticks.includes(t.key);
  const toggle = (k) => { const n = ticks.includes(k) ? ticks.filter((x) => x !== k) : [...ticks, k]; setTicks(n); saveTicks(n); };
  // A new plan starts today and leaves out what is already done.
  const save = (f) => { const p = { role: f.role, level: f.level, hours: f.hours, date: f.date, start: now, skip: [...new Set([...quiz, ...ticks])] }; store(p); setPrefs(p); setEdit(false); };

  if (!prefs || edit) {
    return <>
      {!prefs && <Hero />}
      <section className="section pl" id="plan">
        <Setup initial={prefs} now={now} onSave={save} onCancel={edit ? () => setEdit(false) : null} />
        <p className="pl-hint">Saved only in this browser. No account needed. {edit ? 'Updating starts the plan again from today and leaves out topics you have finished.' : 'Just looking around? Choose any section from the menu.'}</p>
      </section>
    </>;
  }

  const topics = plan.days.flatMap((d) => d.items);
  const done = topics.filter(isDone).length;
  const togo = daysBetween(now, prefs.date);
  const late = plan.days.filter((d) => d.date < now).flatMap((d) => d.items).filter((t) => !isDone(t));
  const current = plan.days.find((d) => d.date === now);
  const next = topics.find((t) => !isDone(t) && linkTo(t));
  const label = (list, v) => list.find(([x]) => x === v)[1];
  return (
    <section className="section pl" id="plan">
      <header className="pl-head">
        <div>
          <h2>{togo > 0 ? `${plural(togo, 'day')} to your interview` : togo === 0 ? 'Your interview is today. Good luck!' : 'Your interview date has passed'}</h2>
          <p>{label(ROLES, prefs.role)} · {label(LEVELS, prefs.level)} · {label(HOURS, prefs.hours)} a day · {nice(prefs.date)}</p>
        </div>
        <button className="pb-btn" onClick={() => setEdit(true)}>Change plan</button>
      </header>
      <div className="pb-progress" role="progressbar" aria-label="Plan progress" aria-valuenow={done} aria-valuemin={0} aria-valuemax={topics.length}><i style={{ width: `${topics.length ? (done / topics.length) * 100 : 0}%` }} /><span>{done} / {topics.length} topics done</span></div>

      {togo > 0 && plan.mustIn < plan.must && <p className="pl-note warn"><b>Tight schedule.</b> {plan.mustIn} of {plan.must} must-know topics fit. The rest are listed at the end. An extra hour a day would help most.</p>}
      {togo > 0 && late.length > 0 && <p className="pl-note warn"><b>{plural(late.length, 'topic')} behind.</b> That is normal. <button className="pb-btn small" onClick={() => save(prefs)}>Re-plan from today</button></p>}
      {next && togo > 0 && <button className="pb-btn primary pl-next" onClick={() => open(linkTo(next))}>Continue: {next.name}</button>}

      <ol className="pl-days">
        {plan.days.map((d) => {
          const all = d.items.length > 0 && d.items.every(isDone);
          return (
            <li key={d.date} className={`${d === current ? 'today' : ''} ${d.date < now ? 'past' : ''}`} aria-current={d === current ? 'date' : undefined}>
              <h3>Day {d.n}{d.review && ': review'}{all && <em> ✓</em>}<small>{d === current ? 'Today' : nice(d.date)}</small></h3>
              {d.review ? (
                <ul className="pl-plain">
                  {prefs.role !== 'back' && <li><button onClick={() => open({ ep: 'frontend', t: 'mock' })}>Take a mock round</button> and note weak topics.</li>}
                  <li>Pick five topics you have done. Explain each one out loud in a minute.</li>
                  <li>{d.n === plan.days.length ? 'Prepare three questions for the interviewer. Sleep well.' : 'Finish anything still open from this week.'}</li>
                </ul>
              ) : <>
                <ul>{d.items.map((t) => <Topic key={t.key} t={t} quiz={quiz.has(t.key)} ticked={ticks.includes(t.key)} toggle={toggle} />)}</ul>
                {!d.items.length && <p className="pl-coding">Catch up, or repeat a topic that felt hard.</p>}
                <p className="pl-coding">💻 Then {mins(plan.coding)} of coding problems elsewhere</p>
              </>}
            </li>
          );
        })}
      </ol>
      <p className="pl-note"><b>Not taught here yet:</b> coding problems (data structures and algorithms), behavioural answers, SQL practice and CSS. The plan reserves time for them, so use another source for those.</p>
      {plan.left.length > 0 && <details className="pl-left"><summary>{plural(plan.left.length, 'topic')} left out because of time</summary><ul>{plan.left.map((t) => <Topic key={t.key} t={t} quiz={quiz.has(t.key)} ticked={ticks.includes(t.key)} toggle={toggle} />)}</ul></details>}
    </section>
  );
}
