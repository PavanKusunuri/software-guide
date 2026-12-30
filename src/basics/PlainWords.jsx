import { PLAIN } from './plain/index.js';
import { BASICS_BY_ID } from './index.js';
import { goTo } from './nav.js';
import { rich } from './rich.jsx';
import './basics.css';

/** The beginner's way into a topic, shown above the detail. */
export default function PlainWords({ area, id }) {
  const e = PLAIN[area]?.[id];
  if (!e) return null;
  return (
    <aside className="pw" aria-label="In plain words">
      <div className="pw-head"><b>🌱 In plain words</b><small>Tap a dotted word for its meaning</small></div>
      <p>{rich(e.p)}</p>
      {e.like && <p><b>Picture it:</b> {rich(e.like)}</p>}
      {e.hard && <p><b>The hard part:</b> {rich(e.hard)}</p>}
      {e.order && <div className="pw-order"><b>How to read this page</b><ol>{e.order.map((o) => <li key={o}>{rich(o)}</li>)}</ol></div>}
      {e.pre?.length > 0 && (
        <div className="pw-pre">
          <span>New to these ideas? Read first:</span>
          {e.pre.map((pid) => <button key={pid} onClick={() => goTo('basics', { t: pid })}>{BASICS_BY_ID[pid].icon} {BASICS_BY_ID[pid].short}</button>)}
        </div>
      )}
    </aside>
  );
}
