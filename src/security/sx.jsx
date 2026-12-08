/* Tiny presentational helpers shared by the security demos. */
export const CodeBox = ({ label, tone = '', children }) => (
  <div className={`sx-code ${tone}`}>
    {label && <small>{label}</small>}
    <pre>{children}</pre>
  </div>
);

export const Verdict = ({ tone = 'info', children }) => (
  <div className={`sx-verdict ${tone}`} role="status" aria-live="polite">{children}</div>
);

/** Row of attack results: [{ name, hit, detail }] — hit=true means the attack worked. */
export function Outcomes({ items }) {
  return (
    <ul className="sx-outcomes">
      {items.map((o) => (
        <li key={o.name} className={o.hit ? 'hit' : 'safe'}>
          <span className="sx-badge">{o.hit ? '💥 BREACHED' : '🛡️ BLOCKED'}</span>
          <div><b>{o.name}</b>{o.detail && <small>{o.detail}</small>}</div>
        </li>
      ))}
    </ul>
  );
}
