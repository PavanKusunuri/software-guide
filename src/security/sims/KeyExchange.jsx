/* Diffie–Hellman with paint: two people agree on a secret colour while a stranger watches everything. */
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Btn, Slider } from '../../playbook/ui.jsx';
import { prefersReduced, useOnScreen } from './live.js';

const P = 23; const G = 5;
const pow = (b, e) => { let r = 1; for (let i = 0; i < e; i += 1) r = (r * b) % P; return r; };
const PUB = [245, 205, 60];
const hsl = (h, s = 0.75, l = 0.52) => { const f = (n) => { const k = (n + h / 30) % 12; const a = s * Math.min(l, 1 - l); return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; };
const mix = (...cs) => [0, 1, 2].map((i) => cs.reduce((s, c) => s + c[i], 0) / cs.length);
const css = (c) => `rgb(${c.map(Math.round).join(',')})`;

const STEPS = [
  { t: 'Agree on a public colour', d: 'Maya and the bank both start with the same yellow. They say it out loud, so the listener has it too.' },
  { t: 'Each picks a secret colour', d: 'Nobody ever sends their secret colour. It stays on their own side.' },
  { t: 'Mix secret and public', d: 'Mixing two paints is easy. Separating them again is practically impossible. That is the whole trick.' },
  { t: 'Swap the mixtures in the open', d: 'The mixtures travel over the café Wi-Fi. The listener copies both.' },
  { t: 'Add your own secret again', d: 'Maya adds her secret to the bank’s mixture, and the bank adds its secret to hers. Both now hold yellow + Maya’s secret + the bank’s secret: the same colour.' },
  { t: 'The listener is stuck', d: 'They hold yellow and both mixtures. Pouring those together gives a colour with too much yellow. It is the wrong key, and all they see from now on is noise.' },
];

const Paint = ({ c, label, num, from = 0, big, lock }) => (
  <motion.div className={`sm-paint ${big ? 'big' : ''}`} initial={{ opacity: 0, x: from, scale: 0.5 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }} transition={{ type: 'spring', stiffness: 90, damping: 15 }}>
    <i style={{ background: css(c), boxShadow: `0 0 18px ${css(c)}66` }}>{lock && '🔒'}</i><span>{label}</span>{num != null && <code>{num}</code>}
  </motion.div>
);

export function KeyExchange() {
  const ref = useRef(null);
  const visible = useOnScreen(ref);
  const [still] = useState(prefersReduced);
  const [s, setS] = useState(0);
  const [auto, setAuto] = useState(!still);
  const [a, setA] = useState(6);
  const [b, setB] = useState(15);
  useEffect(() => {
    if (!auto || !visible) return undefined;
    if (s >= STEPS.length - 1) { setAuto(false); return undefined; }
    const id = setTimeout(() => setS((n) => n + 1), 4200);
    return () => clearTimeout(id);
  }, [auto, visible, s]);
  const go = (n) => { setAuto(false); setS(n); };
  const ca = hsl(160 + a * 4.5); const cb = hsl(262 + b * 4.5);
  const ma = mix(PUB, ca); const mb = mix(PUB, cb); const key = mix(PUB, ca, cb);
  const A = pow(G, a); const B = pow(G, b); const K = pow(B, a);

  return (
    <div className="sm-kx" ref={ref}>
      <div className="sm-kx-grid">
        <div className="sm-side">
          <h4>👩 Maya</h4>
          <AnimatePresence>
            <Paint key="p" c={PUB} label="public" num={`g=${G}`} />
            {s >= 1 && <Paint key="s" c={ca} label="her secret" num={`a=${a}`} lock />}
            {s >= 2 && <Paint key="m" c={ma} label="her mixture" num={`${G}^${a} → ${A}`} />}
            {s >= 3 && <Paint key="o" c={mb} label="from the bank" num={B} from={still ? 0 : 160} />}
            {s >= 4 && <Paint key="k" c={key} label="shared key" num={`${B}^${a} → ${K}`} big />}
          </AnimatePresence>
        </div>
        <div className="sm-side wire">
          <h4>🦹 Listener</h4>
          <AnimatePresence>
            <Paint key="p" c={PUB} label="public" num={`g=${G}`} />
            {s >= 3 && <Paint key="a" c={ma} label="Maya’s mix" num={A} from={still ? 0 : -110} />}
            {s >= 3 && <Paint key="b" c={mb} label="bank’s mix" num={B} from={still ? 0 : 110} />}
            {s >= 5 && <Paint key="x" c={mix(ma, mb)} label="wrong key ✘" big />}
          </AnimatePresence>
        </div>
        <div className="sm-side">
          <h4>🏦 Bank</h4>
          <AnimatePresence>
            <Paint key="p" c={PUB} label="public" num={`g=${G}`} />
            {s >= 1 && <Paint key="s" c={cb} label="its secret" num={`b=${b}`} lock />}
            {s >= 2 && <Paint key="m" c={mb} label="its mixture" num={`${G}^${b} → ${B}`} />}
            {s >= 3 && <Paint key="o" c={ma} label="from Maya" num={A} from={still ? 0 : -160} />}
            {s >= 4 && <Paint key="k" c={key} label="shared key" num={`${A}^${b} → ${pow(A, b)}`} big />}
          </AnimatePresence>
        </div>
      </div>
      <p className="aws-say map" aria-live="polite"><span>{s + 1}/{STEPS.length}</span><span className="sm-say"><b>{STEPS[s].t}.</b> {STEPS[s].d}</span></p>
      <div className="aws-controls">
        <Btn small onClick={() => go(s - 1)} disabled={s === 0}>◀ Back</Btn>
        <Btn small tone="primary" onClick={() => { if (!auto && s === STEPS.length - 1) setS(0); setAuto((v) => !v); }}>{auto ? '⏸ Pause' : s === STEPS.length - 1 ? '↻ Replay' : '▶ Play'}</Btn>
        <Btn small onClick={() => go(s + 1)} disabled={s === STEPS.length - 1}>Next ▶</Btn>
        <div className="aws-dots">{STEPS.map((x, i) => <button key={x.t} className={i === s ? 'on' : i < s ? 'past' : ''} onClick={() => go(i)} aria-label={`Step ${i + 1}: ${x.t}`} />)}</div>
      </div>
      <div className="sm-two"><Slider label="Maya’s secret number" value={a} min={2} max={21} onChange={setA} /><Slider label="The bank’s secret number" value={b} min={2} max={21} onChange={setB} /></div>
      <p className="pb-note">The numbers under the paint are the real maths: multiply {G} by itself and keep the remainder after dividing by {P}. Whatever you choose, both sides land on the same number. With a number as small as {P}, a listener could simply try every option; real TLS uses numbers so large that this is hopeless. And the paint only hides the key. The <b>certificate</b> is what proves that you are mixing with the real bank and not with the listener.</p>
    </div>
  );
}
