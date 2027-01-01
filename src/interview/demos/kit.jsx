import { rich } from '../../playbook/Playbook.jsx';
import { Btn } from '../../playbook/ui.jsx';

/** One-line conclusion under a demo. Supports **bold** and `code`. */
export const Say = ({ tone = '', children }) => (
  <p className={`iv-say ${tone}`} role="status" aria-live="polite">{typeof children === 'string' ? rich(children) : children}</p>
);

export const Pre = ({ label, children }) => <div className="iv-pre">{label && <small>{label}</small>}<pre>{children}</pre></div>;

/** Back / Next / Restart for anything that is played one step at a time. */
export const StepBar = ({ i, n, set }) => (
  <div className="pb-row">
    <Btn small onClick={() => set(Math.max(0, i - 1))} disabled={i === 0}>← Back</Btn>
    <Btn small tone="primary" onClick={() => set(Math.min(n, i + 1))} disabled={i >= n}>Step →</Btn>
    <Btn small onClick={() => set(0)} disabled={i === 0}>Restart</Btn>
    <span className="pb-hintline">{i} / {n}</span>
  </div>
);

export const Scroll = ({ children }) => <div className="iv-scroll">{children}</div>;
export const Box = ({ title, tone = '', children }) => <div className={`iv-box ${tone}`}>{title && <b className="iv-boxt">{title}</b>}{children}</div>;
export const Chips = ({ items, empty = 'empty' }) => (
  <div className="iv-chips">{items.length ? items.map((x, i) => <span key={x.k ?? i} className={x.tone || ''}>{x.t ?? x}</span>) : <em>{empty}</em>}</div>
);
