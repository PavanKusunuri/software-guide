import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { LESSONS } from '../playbook/content/index.js';
import { PATTERNS } from '../patterns/index.js';
import { TOPICS } from '../aws/content/index.js';
import { SEC_LESSONS } from '../security/content.js';
import { ARCHS } from '../arch/content.js';
import { SYSTEMS } from '../systems/content.js';
import { LESSONS as JSP } from '../jsprep/content/index.js';
import { LESSONS as SQL } from '../sql/lessons.js';
import { ROLES, LEVELS, TIMELINES, CURRICULUM } from './plan.js';
import Framework from './Framework.jsx';
import Estimate from './Estimate.jsx';
import Cheats from './Cheats.jsx';
import { useNav } from '../nav/NavContext.jsx';
import './interview.css';

const KEY = 'scalelab.interview.plan';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } };
const write = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* ignore */ } };
const readDone = (k) => { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch { return []; } };

import { PROBLEMS as DESIGN_PROBLEMS } from '../problems/content.js';
import { PROBLEMS as LLD_PROBLEMS } from '../lld/content.js';
import { DEFS as LESSON_DEFS } from '../lessons/defs.js';

const CASES = { netflix: 'Netflix', whatsapp: 'WhatsApp', phonepe: 'PhonePe', booking: 'Ticket Booking', uber: 'Uber', youtube: 'YouTube', instagram: 'Instagram' };
const TITLES = {
  playbook: Object.fromEntries(LESSONS.map((l) => [l.id, l.title])),
  patterns: Object.fromEntries(PATTERNS.map((p) => [p.id, p.title])),
  aws: Object.fromEntries(TOPICS.map((t) => [t.id, t.title || t.name])),
  security: Object.fromEntries(SEC_LESSONS.map((l) => [l.id, l.title])),
  arch: Object.fromEntries(ARCHS.map((a) => [a.id, a.title || a.name])),
  cases: CASES,
  systems: Object.fromEntries(SYSTEMS.map((s) => [s.id, `${s.name}: ${s.topic}`])),
  jsprep: Object.fromEntries(JSP.map((l) => [l.id, l.title])),
  sql: Object.fromEntries(SQL.map((l) => [l.id, l.title])),
  problems: Object.fromEntries(DESIGN_PROBLEMS.map((l) => [l.id, l.title])),
  lld: Object.fromEntries(LLD_PROBLEMS.map((l) => [l.id, l.title])),
  ...Object.fromEntries(Object.values(LESSON_DEFS).map((d) => [d.id, Object.fromEntries(d.lessons.map((l) => [l.id, l.title]))])),
  interview: { framework: 'System-design interview framework', estimate: 'Back-of-envelope estimation toolkit', cheats: 'Trade-off cheat sheets' },
};
const SECTION = { playbook: 'Playbook', patterns: 'Pattern', aws: 'AWS', security: 'Security', arch: 'Architecture', cases: 'Case study', systems: 'System design', jsprep: 'JS interview', sql: 'SQL Lab', interview: 'Interview toolkit', problems: 'Design problem', lld: 'Machine coding', behavioral: 'Behavioural', cs: 'Core CS', frontend: 'Frontend', career: 'Career', foundations: 'Foundations' };
const DONE_KEYS = { playbook: 'scalelab.playbook.done', aws: 'scalelab.aws.done', security: 'scalelab.security.done' };
const PARAM = { playbook: 't', aws: 't', security: 't', patterns: 'p', arch: 'a' };

/* Pick the topics that fit the time budget. Topics at the target level come first, then one level below, then the rest;
   the chosen set is returned in curriculum order so the schedule still builds from basics to advanced. */
function selectStops(role, level, days, hours) {
  const pool = CURRICULUM.filter((c) => c[2] <= level && c[3].includes(role));
  const budget = Math.max(1, days - 1) * hours * 60;
  const ranked = pool.map((c, i) => ({ c, i, d: level - c[2] })).sort((x, y) => (x.d === 0 ? -1 : y.d === 0 ? 1 : x.d - y.d) || x.i - y.i);
  let used = 0; const keep = new Set();
  for (const r of ranked) { if (used + r.c[4] > budget) continue; used += r.c[4]; keep.add(r.i); }
  return pool.filter((_, i) => keep.has(i));
}

function buildPlan(role, level, days, hours) {
  const study = selectStops(role, level, days, hours);
  const perDay = Array.from({ length: days }, () => []);
  const studyDays = Math.max(1, days - 1);
  study.forEach((s, i) => perDay[Math.min(studyDays - 1, Math.floor((i * studyDays) / study.length))].push(s));
  return perDay;
}

function tabFromUrl() {
  try { const t = new URLSearchParams(location.search).get('t'); return ['plan', 'framework', 'estimate', 'cheats'].includes(t) ? t : 'plan'; } catch { return 'plan'; }
}

export default function Interview() {
  const nav = useNav();
  const onGo = (ep, _param, id) => (ep === 'cases' ? nav.go(id) : nav.go(ep, id));
  const [tab, setTab] = useState(tabFromUrl);
  const [cfg, setCfg] = useState(() => read());
  const [draft, setDraft] = useState(() => read() || { role: 'b', level: 2, days: 28, hours: 2 });
  const [editing, setEditing] = useState(() => !read());

  const setTabUrl = (t) => {
    setTab(t);
    try { const u = new URL(location.href); u.searchParams.set('ep', 'interview'); u.searchParams.set('t', t); history.replaceState(null, '', u); } catch { /* ignore */ }
  };
  useEffect(() => { const x = new URLSearchParams(location.search).get('t'); if (x) document.getElementById('iv-top')?.scrollIntoView(); }, []);

  const start = () => { const c = { ...draft, done: cfg ? cfg.done : [] }; setCfg(c); write(c); setEditing(false); };
  const toggle = (key) => {
    const done = cfg.done.includes(key) ? cfg.done.filter((k) => k !== key) : [...cfg.done, key];
    const c = { ...cfg, done }; setCfg(c); write(c);
  };

  return (
    <section className="section iv" id="iv-top">
      <div className="section-head">
        <span className="eyebrow">🎯 Interview prep</span>
        <h2>Your interview game plan</h2>
        <p>A day-by-day study plan, the framework to structure every answer, and the numbers to do estimation on the spot.</p>
      </div>
      <div className="iv-tabs" role="tablist">
        {[['plan', '🗓️ Study plan'], ['framework', '🧭 Answer framework'], ['estimate', '🧮 Estimation toolkit'], ['cheats', '⚖️ Trade-off cheat sheets']].map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTabUrl(id)}>{label}</button>
        ))}
      </div>
      {tab === 'framework' && <Framework />}
      {tab === 'estimate' && <Estimate />}
      {tab === 'cheats' && <Cheats onGo={onGo} />}
      {tab === 'plan' && (editing || !cfg
        ? <Setup draft={draft} setDraft={setDraft} onStart={start} canCancel={!!cfg} onCancel={() => setEditing(false)} />
        : <Plan cfg={cfg} onToggle={toggle} onEdit={() => { setDraft({ role: cfg.role, level: cfg.level, days: cfg.days, hours: cfg.hours || 2 }); setEditing(true); }} onGo={onGo} setTab={setTabUrl} />)}
    </section>
  );
}

function Pick({ label, items, value, onChange, render }) {
  return (
    <fieldset className="iv-pick">
      <legend>{label}</legend>
      <div>
        {items.map((it) => (
          <button key={it.id} className={value === it.id ? 'on' : ''} onClick={() => onChange(it.id)} aria-pressed={value === it.id}>
            {render(it)}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

const HOURS = [{ id: 1, name: '1 h / day', blurb: 'Busy schedule' }, { id: 2, name: '2 h / day', blurb: 'Balanced' }, { id: 3, name: '3 h / day', blurb: 'Intensive' }, { id: 5, name: '5 h / day', blurb: 'Full-time prep' }];

function Setup({ draft, setDraft, onStart, canCancel, onCancel }) {
  const total = CURRICULUM.filter((c) => c[2] <= draft.level && c[3].includes(draft.role));
  const picked = selectStops(draft.role, draft.level, draft.days, draft.hours);
  const hours = Math.round(picked.reduce((a, c) => a + c[4], 0) / 60 * 10) / 10;
  const trimmed = total.length - picked.length;
  return (
    <motion.div className="iv-card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <h3>Build my plan</h3>
      <Pick label="1. Role" items={ROLES} value={draft.role} onChange={(role) => setDraft({ ...draft, role })} render={(r) => <><span>{r.icon}</span><b>{r.name}</b><small>{r.blurb}</small></>} />
      <Pick label="2. Level you are interviewing for" items={LEVELS} value={draft.level} onChange={(level) => setDraft({ ...draft, level })} render={(l) => <><b>{l.name}</b><small>{l.blurb}</small></>} />
      <Pick label="3. Time until the interview" items={TIMELINES} value={draft.days} onChange={(days) => setDraft({ ...draft, days })} render={(t) => <><b>{t.name}</b><small>{t.blurb}</small></>} />
      <Pick label="4. Study time per day" items={HOURS} value={draft.hours} onChange={(h) => setDraft({ ...draft, hours: h })} render={(t) => <><b>{t.name}</b><small>{t.blurb}</small></>} />
      <p className="iv-sum">That is <b>{picked.length} topics</b> (about <b>{hours} hours</b>) over <b>{draft.days} days</b>, ending with a review and mock-interview day.{trimmed > 0 && <> {trimmed} lower-priority topics did not fit your time budget; the plan keeps the ones closest to your level first. Add study time or days to include them.</>}</p>
      <div className="iv-actions">
        <button className="btn primary" onClick={onStart}>Create my plan</button>
        {canCancel && <button className="btn" onClick={onCancel}>Cancel</button>}
      </div>
    </motion.div>
  );
}

function Plan({ cfg, onToggle, onEdit, onGo, setTab }) {
  const plan = useMemo(() => buildPlan(cfg.role, cfg.level, cfg.days, cfg.hours || 2), [cfg.role, cfg.level, cfg.days, cfg.hours]);
  const external = useMemo(() => Object.fromEntries(Object.entries(DONE_KEYS).map(([ep, k]) => [ep, readDone(k)])), []);
  const keyOf = (s) => `${s[0]}:${s[1]}`;
  const all = plan.flat();
  const stepsDone = all.filter((s) => cfg.done.includes(keyOf(s))).length;
  const pct = all.length ? Math.round((stepsDone / all.length) * 100) : 0;
  const role = ROLES.find((r) => r.id === cfg.role); const level = LEVELS.find((l) => l.id === cfg.level); const tl = TIMELINES.find((t) => t.id === cfg.days);
  const open = (s) => { if (s[0] === 'interview') setTab(s[1]); else onGo(s[0], PARAM[s[0]], s[1]); };
  const todayIdx = plan.findIndex((d) => d.some((s) => !cfg.done.includes(keyOf(s))));

  return (
    <div>
      <div className="iv-card iv-head">
        <div>
          <b>{role.icon} {role.name} · {level.name} · {tl.name}</b>
          <div className="iv-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${pct}%` }} /></div>
          <small>{stepsDone} of {all.length} topics done ({pct}%){todayIdx >= 0 ? ` · next up: Day ${todayIdx + 1}` : ' · all study days complete, do your mock!'}</small>
        </div>
        <button className="btn" onClick={onEdit}>Change plan</button>
      </div>
      <ol className="iv-days">
        {plan.map((stops, di) => {
          const mins = stops.reduce((a, s) => a + s[4], 0);
          const dayDone = stops.length > 0 && stops.every((s) => cfg.done.includes(keyOf(s)));
          const isLast = di === plan.length - 1;
          return (
            <li key={di} className={`iv-day ${dayDone ? 'done' : ''} ${di === todayIdx ? 'now' : ''}`}>
              <header>
                <b>Day {di + 1}{isLast ? ' · Review + mock' : ''}</b>
                {!isLast && <small>{stops.length} topics · ~{mins} min</small>}
                {dayDone && <span>✅</span>}
              </header>
              {isLast ? (
                <ul>
                  <li className="iv-note">Re-run the <button className="link" onClick={() => setTab('framework')}>answer framework</button> out loud on two case studies you have not memorised. Time yourself.</li>
                  <li className="iv-note">Skim the <button className="link" onClick={() => setTab('cheats')}>trade-off cheat sheets</button> and rehearse each "say it like this" line aloud.</li>
                  <li className="iv-note">Redo the quizzes you got wrong, then pick one case study and explain it to a friend (or the wall) in 35 minutes.</li>
                  <li className="iv-note">Practise estimation with the <button className="link" onClick={() => setTab('estimate')}>calculator</button>: do three problems with no tool, then check yourself.</li>
                </ul>
              ) : (
                <ul>
                  {stops.map((s) => {
                    const k = keyOf(s); const ticked = cfg.done.includes(k);
                    const had = external[s[0]]?.includes(s[1]);
                    return (
                      <li key={k} className={ticked ? 'ticked' : ''}>
                        <label><input type="checkbox" checked={ticked} onChange={() => onToggle(k)} /> <span className="sr">Mark done</span></label>
                        <button className="iv-stop" onClick={() => open(s)}>
                          <em>{SECTION[s[0]]}</em>
                          <b>{TITLES[s[0]][s[1]] || s[1]}</b>
                          <small>{s[5]} · ~{s[4]} min{had ? ' · quiz passed ✓' : ''}</small>
                        </button>
                      </li>
                    );
                  })}
                  {stops.length === 0 && <li className="iv-note">Rest or catch up on earlier days.</li>}
                </ul>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
