import { Link } from '../nav/NavContext.jsx';
import { rich } from '../playbook/kit.jsx';
import { TOC_BY_ID } from './toc.js';
import './basics.css';

/* Lets the Start Here lesson offer a way back to this topic. */
const markOrigin = () => { try { history.replaceState({ fromTopic: true }, ''); } catch { /* ignore */ } };

/** The beginner's way into a topic, shown above the detail. */
export default function PlainWords({ entry: e }) {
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
          {e.pre.map((id) => <Link key={id} ep="basics" item={id} onClick={markOrigin}>{TOC_BY_ID[id].icon} {TOC_BY_ID[id].short}</Link>)}
        </div>
      )}
    </aside>
  );
}
