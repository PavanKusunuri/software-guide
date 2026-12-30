import { useMemo } from 'react';
import { PLAYBOOK } from 'virtual:site-summary';
import { Link } from '../nav/NavContext.jsx';
import { usePageLabels, useSaved } from '../nav/useStore.js';
import PageList from './PageList.jsx';

const readDone = () => { try { return JSON.parse(localStorage.getItem('scalelab.playbook.done') || '[]'); } catch { return []; } };

/* Shown on the home page once there is something to come back to. */
export default function YourLearning() {
  const done = useMemo(readDone, []);
  const { bookmarks, recent } = useSaved();
  const label = usePageLabels(bookmarks.length + recent.length > 0);
  if (!done.length && !bookmarks.length && !recent.length) return null;

  const next = done.length ? PLAYBOOK.find((l) => !done.includes(l.id)) : null;
  const last = recent[0] ? label(recent[0]) : null;
  const pct = Math.round((done.length / PLAYBOOK.length) * 100);
  return (
    <section className="hm-you" aria-labelledby="hm-you-h">
      <div className="hm-you-top">
        <div>
          <h2 id="hm-you-h">Welcome back</h2>
          {done.length > 0 && (
            <>
              <p>You have passed <strong>{done.length}</strong> of {PLAYBOOK.length} Playbook quick checks.</p>
              <div className="hm-bar" role="progressbar" aria-label="Playbook progress" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${pct}%` }} /></div>
            </>
          )}
        </div>
        {next
          ? <Link ep="playbook" item={next.id} className="btn primary">Continue: {next.title} →</Link>
          : last && <Link ep={last.ep} item={last.item} className="btn primary">Continue: {last.title} →</Link>}
      </div>
      {(bookmarks.length > 0 || recent.length > 0) && (
        <div className="hm-you-lists">
          {bookmarks.length > 0 && <div><h3>Saved</h3><PageList keys={bookmarks.slice(0, 4)} label={label} /></div>}
          {recent.length > 0 && <div><h3>Recently viewed</h3><PageList keys={recent.slice(0, 4)} label={label} /></div>}
        </div>
      )}
      <p className="hm-you-all"><Link ep="progress">All saved items and progress →</Link></p>
    </section>
  );
}
