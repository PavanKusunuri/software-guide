import { EVIDENCE, SRC } from './data.js';

export function Badge({ level }) {
  const e = EVIDENCE[level];
  return <span className={`badge ${level}`} title={e.hint}>{e.icon} {e.label}</span>;
}

export function Sources({ keys }) {
  if (!keys?.length) return null;
  return (
    <div className="srcs">
      {keys.map((k) => <a key={k} href={SRC[k].url} target="_blank" rel="noreferrer noopener">↗ {SRC[k].label}</a>)}
    </div>
  );
}
