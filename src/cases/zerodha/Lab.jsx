import { useState } from 'react';
import { Badge, Chapter, Sources } from '../../casekit/ui.jsx';

const START = {
  sell: [{ id: 1, who: 'Meera', p: 101, q: 20 }, { id: 2, who: 'Dev', p: 101, q: 30 }, { id: 3, who: 'Fund A', p: 102, q: 60 }, { id: 4, who: 'Lila', p: 104, q: 40 }],
  buy: [{ id: 5, who: 'Ravi', p: 99, q: 40 }, { id: 6, who: 'Fund B', p: 98, q: 80 }, { id: 7, who: 'Sara', p: 98, q: 10 }, { id: 8, who: 'Omar', p: 96, q: 50 }],
  next: 9,
};
/** Best price first; at the same price, whoever came first. */
const sorted = (side, rows) => [...rows].sort((a, b) => (side === 'sell' ? a.p - b.p : b.p - a.p) || a.id - b.id);

function match(book, side, type, price, qty) {
  const other = side === 'buy' ? 'sell' : 'buy';
  const fits = (p) => type === 'market' || (side === 'buy' ? p <= price : p >= price);
  const fills = [];
  let left = qty;
  const rest = sorted(other, book[other]).map((o) => {
    if (!left || !fits(o.p)) return o;
    const q = Math.min(left, o.q);
    left -= q;
    fills.push({ who: o.who, p: o.p, q });
    return { ...o, q: o.q - q };
  }).filter((o) => o.q > 0);
  const mine = left && type === 'limit' ? sorted(side, [...book[side], { id: book.next, who: 'You', p: price, q: left }]) : book[side];
  return { book: { [other]: rest, [side]: mine, next: book.next + 1 }, fills, left };
}

const Side = ({ title, rows, color }) => {
  const most = Math.max(60, ...rows.map((r) => r.q));
  return (
    <div>
      <h3 className="ck-h3" style={{ color }}>{title}</h3>
      <div className="ck-bars">
        {rows.length ? rows.map((r) => <div key={r.id} className="ck-bar"><span><b>₹{r.p}</b> · {r.who}</span><i><b style={{ width: `${(r.q / most) * 100}%`, background: color }} /></i><em>{r.q}</em></div>) : <p className="ctl-hint">Nobody is waiting.</p>}
      </div>
    </div>
  );
};

export default function Lab() {
  const [book, setBook] = useState(START);
  const [side, setSide] = useState('buy');
  const [type, setType] = useState('limit');
  const [price, setPrice] = useState(101);
  const [qty, setQty] = useState(25);
  const [res, setRes] = useState(null);
  const send = () => { const r = match(book, side, type, price, qty); setBook(r.book); setRes({ ...r, side, type, price, qty }); };
  const reset = () => { setBook(START); setRes(null); };
  const got = res ? res.qty - res.left : 0;
  const avg = got ? res.fills.reduce((s, f) => s + f.p * f.q, 0) / got : 0;
  const levels = res ? new Set(res.fills.map((f) => f.p)).size : 0;
  return (
    <Chapter id="lab" eyebrow="📖 Order book lab" title="What the exchange does with your order" lead="This is the waiting list for one share. Send orders and watch who you trade with. The rule is always the same: best price first, then first come, first served.">
      <div className="ck-two">
        <div className="panel">
          <div className="ck-lab-row" role="group" aria-label="Side">{[['buy', '🟢 Buy'], ['sell', '🔴 Sell']].map(([k, l]) => <button key={k} className={`chip ${side === k ? 'on' : ''}`} aria-pressed={side === k} onClick={() => setSide(k)}>{l}</button>)}</div>
          <div className="ck-lab-row" role="group" aria-label="Kind of order">{[['limit', 'Limit: my price or better'], ['market', 'Market: any price, now']].map(([k, l]) => <button key={k} className={`chip ${type === k ? 'on' : ''}`} aria-pressed={type === k} onClick={() => setType(k)}>{l}</button>)}</div>
          <div className="ck-lab-row" role="group" aria-label="Price"><span>Price</span>{[97, 99, 100, 101, 102, 104].map((p) => <button key={p} className={`chip ${type === 'limit' && price === p ? 'on' : ''}`} aria-pressed={price === p} disabled={type === 'market'} onClick={() => setPrice(p)}>₹{p}</button>)}</div>
          <div className="ck-lab-row" role="group" aria-label="Shares"><span>Shares</span>{[10, 25, 60, 120].map((q) => <button key={q} className={`chip ${qty === q ? 'on' : ''}`} aria-pressed={qty === q} onClick={() => setQty(q)}>{q}</button>)}</div>
          <div className="btn-row"><button className="btn" onClick={send}>Send the order</button><button className="btn ghost" onClick={reset}>↺ Start again</button></div>
          <Badge level="general" /><Sources keys={['journey']} />
        </div>
        <div className="panel" style={{ display: 'grid', gap: 20 }}>
          <Side title="People who want to sell" rows={book.sell} color="#ff6b73" />
          <Side title="People who want to buy" rows={book.buy} color="#2ecc71" />
        </div>
      </div>
      <p className={`ck-verdict ${!res ? '' : !got ? 'warn' : res.left ? 'warn' : levels > 1 ? 'warn' : 'good'}`} aria-live="polite">
        {!res ? 'Try this: buy 60 shares at any price, and look at what you paid for the last ones.' : (
          <>
            {got > 0 && <><b>{res.side === 'buy' ? 'Bought' : 'Sold'} {got} at an average of ₹{avg.toFixed(2)}.</b> {res.fills.map((f) => `${f.q} at ₹${f.p} with ${f.who}`).join(', ')}. </>}
            {levels > 1 && 'The first price ran out, so the rest traded at a worse one. This is called slippage, and it is the risk of a market order. '}
            {res.left > 0 && (res.type === 'limit' ? <><b>{res.left} {got ? 'are still waiting' : 'shares are waiting'} in the book at ₹{res.price}.</b> On Kite you would see OPEN.</> : <><b>{res.left} found nobody on the other side.</b> The book was empty.</>)}
          </>
        )}
      </p>
    </Chapter>
  );
}
