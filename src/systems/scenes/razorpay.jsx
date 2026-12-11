import { C, Box, Wire, Packet, Pill, Note, Cross, curve } from '../../arch/engine.jsx';

const rev = (a) => [...a].reverse();
const STATES = ['created', 'authorized', 'captured'];

const W_MR = curve([170, 440], [300, 410], [350, 320]);
const W_SR = curve([170, 120], [300, 150], [350, 240]);
const W_RB = curve([510, 240], [620, 130], [685, 130]);
const W_RS = curve([510, 320], [620, 430], [685, 430]);
const W_SM = [[100, 152], [100, 408]];

export default {
  steps: [
    { title: 'Create an order on your server', text: 'Your server tells the payment provider the amount and currency and gets back an order ID. The amount is fixed server-side, not by the browser.', dur: 7 },
    { title: 'The customer pays', text: 'Checkout opens for that order. The customer picks UPI, card or net banking, and the provider forwards the request to the bank or payment network.', dur: 8 },
    { title: 'The bank authorizes', text: 'The bank approves. The payment is now authorized, but that is not yet money in your account.', dur: 7 },
    { title: 'Capture', text: 'The payment is captured, automatically or by your call. Only a captured payment is money you will receive.', dur: 6 },
    { title: 'Verify the success response', text: 'The browser hands you the order ID, payment ID and a signature. Your server recomputes HMAC-SHA256 over “order_id|payment_id” with your secret key and compares. Never trust the browser alone.', dur: 10 },
    { title: 'Webhooks are the safety net', text: 'The provider also calls your server directly, signed with HMAC-SHA256 over the raw body. This works even if the customer closed the tab, and the same event may arrive twice, so handle it idempotently.', dur: 11 },
    { title: 'Settlement comes later', text: 'The provider pays out to your bank account later, on your account’s settlement schedule. Finance then reconciles payouts against payments.', dur: 7 },
  ],

  draw({ s, p }) {
    const state = s < 2 ? 0 : s < 3 ? 1 : 2;
    const tabClosed = s === 5;
    return (
      <g>
        {STATES.map((st, i) => (
          <Pill key={st} x={640 + i * 120} y={38} text={st} color={i <= state && s >= 1 ? C.green : C.grey} solid={i === state && s >= 1} show size={12.5} />
        ))}
        <Note x={500} y={42} size={11.5} anchor="end" color="#7c879d">payment state →</Note>

        <Wire pts={W_MR} color={C.cyan} on={s === 0 || s === 3 || s === 5} />
        <Wire pts={W_SR} color={C.violet} on={s === 1} />
        <Wire pts={W_RB} color={C.amber} on={s === 1 || s === 2} />
        <Wire pts={W_RS} color={C.green} on={s === 6} show={s >= 6} />
        <Wire pts={W_SM} color={C.blue} on={s === 4} show={s === 4} />

        <Box x={100} y={120} w={140} h={64} icon={tabClosed ? '🚪' : '🧑'} label="Customer" sub={tabClosed ? 'closed the tab' : 'browser'} color={C.violet} dim={tabClosed} hot={s === 1 && p < 0.25} />
        <Box x={100} y={440} w={140} h={64} icon="🖥️" label="Your server" sub="merchant backend" color={C.cyan} hot={s === 0 || s === 3 || s === 4 || s === 5} />
        <Box x={430} y={280} w={170} h={90} icon="💳" label="Payment provider" sub="orders · checkout · API" color={C.green} hot={s === 0 || s === 1 || s === 3} />
        <Box x={780} y={130} w={190} h={64} icon="🏦" label="Bank / network / UPI" sub={s === 2 ? 'approved' : 'authorizes'} color={C.amber} hot={s === 1 || s === 2} dim={s >= 4} />
        <Box x={780} y={430} w={190} h={64} icon="💰" label="Your bank account" sub="gets paid out" color={C.blue} show={s >= 6} hot={s === 6 && p > 0.5} />

        {s === 0 && (
          <>
            <Packet pts={W_MR} p={p} from={0.05} to={0.4} color={C.cyan} label="create order" />
            <Packet pts={rev(W_MR)} p={p} from={0.5} to={0.85} color={C.green} label="order_id" />
          </>
        )}
        {s === 1 && (
          <>
            <Packet pts={W_SR} p={p} from={0.05} to={0.35} color={C.violet} label="pay (UPI / card)" />
            <Packet pts={W_RB} p={p} from={0.4} to={0.75} color={C.amber} label="authorize?" />
          </>
        )}
        {s === 2 && (
          <>
            <Packet pts={rev(W_RB)} p={p} from={0.1} to={0.5} color={C.green} label="approved" />
            <Pill x={430} y={180} text="authorized ≠ in your account" color={C.amber} show={p > 0.5} />
          </>
        )}
        {s === 3 && (
          <>
            <Packet pts={W_MR} p={p} from={0.1} to={0.45} color={C.cyan} label="capture" />
            <Pill x={430} y={180} text="captured ✓" color={C.green} show={p > 0.5} />
          </>
        )}
        {s === 4 && (
          <>
            <Packet pts={[[100, 152], [100, 408]]} p={p} from={0.05} to={0.45} color={C.violet} label="order_id | payment_id + signature" />
            <Pill x={370} y={440} text="recompute HMAC with secret key" color={C.cyan} show={p > 0.5} />
            <Pill x={370} y={485} text={p > 0.78 ? 'match ✓ trust it' : 'compare…'} color={p > 0.78 ? C.green : C.grey} show={p > 0.6} />
          </>
        )}
        {s === 5 && (
          <>
            <Packet pts={rev(W_MR)} p={p} from={0.05} to={0.35} color={C.green} label="payment.captured + signature" />
            <Packet pts={rev(W_MR)} p={p} from={0.5} to={0.8} color={C.green} label="same event again" />
            <Pill x={370} y={440} text="verify raw-body HMAC" color={C.cyan} show={p > 0.35} />
            <Pill x={370} y={485} text="2nd copy: already processed, skip" color={C.amber} show={p > 0.8} />
          </>
        )}
        {s === 6 && (
          <>
            <Packet pts={W_RS} p={p} from={0.1} to={0.55} color={C.green} label="payout" />
            <Note x={640} y={510} size={12.5} show={p > 0.6}>reconcile: do payouts match payments?</Note>
          </>
        )}
      </g>
    );
  },
};
