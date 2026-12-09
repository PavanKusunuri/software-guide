import { C, Box, Wire, Packet, Pill, Note, Cross, curve } from '../../arch/engine.jsx';

const rev = (a) => [...a].reverse();
const W_AA = [[150, 280], [190, 280]];
const W_AI = [[250, 250], [250, 142]];
const W_AO = [[310, 280], [355, 280]];
const W_OL = [[430, 312], [430, 440]];
const W_OU = [[505, 280], [540, 280]];
const W_UN = [[660, 280], [700, 280]];
const W_NP = curve([780, 255], [850, 170], [865, 150]);
const W_NY = curve([780, 305], [850, 390], [865, 410]);
const W_REC = curve([600, 440], [560, 400], [500, 312]);

export default {
  steps: [
    { title: 'Request with an idempotency key', text: 'The app sends “pay ₹499” with a unique key made once for this attempt. The API tries to insert that key into the idempotency store. A new key means: proceed.', dur: 8 },
    { title: 'Through the switch to the banks', text: 'The orchestrator saves the state, then sends the request via the UPI gateway to the central switch, which asks the payer’s bank to debit and the payee’s bank to credit.', dur: 9 },
    { title: 'The reply is lost: pending, not failed', text: 'A timeout does not mean failure: the money may have moved. The state becomes UNKNOWN and the system keeps asking the network for the status until it gets a final answer.', dur: 11 },
    { title: 'A retry cannot double-charge', text: 'The user taps again and the app resends the same key. The store already has it, so the saved result is returned and nothing reaches the banks.', dur: 9 },
    { title: 'Record both sides together', text: 'On success the debit and credit entries are written in one database transaction. The entries always sum to zero, and mistakes are fixed by adding reversing entries.', dur: 9 },
    { title: 'A bank is down: fail fast, reconcile later', text: 'The circuit breaker for that bank opens so new payments fail quickly with a clear message instead of piling up. Later, reconciliation compares records with the network’s files.', dur: 11 },
  ],

  draw({ s, p }) {
    const bankDead = s === 5 && p > 0.15;
    const state = s === 0 ? 'INITIATED' : s === 1 ? (p > 0.8 ? 'SUCCESS' : 'SENT_TO_NETWORK') : s === 2 ? (p < 0.3 ? 'SENT_TO_NETWORK' : p < 0.78 ? 'UNKNOWN' : 'SUCCESS') : s === 5 ? (p > 0.4 ? 'FAILED: bank unavailable' : 'INITIATED') : 'SUCCESS';
    const stateColor = state.startsWith('UNKNOWN') ? C.amber : state.startsWith('FAILED') ? C.red : state === 'SUCCESS' ? C.green : C.cyan;
    const brk = s === 5 && p > 0.3;
    return (
      <g>
        <Wire pts={W_AA} color={C.blue} on={s === 0 || s === 3} />
        <Wire pts={W_AI} color={C.amber} on={s === 0 || s === 3} />
        <Wire pts={W_AO} color={C.cyan} on={s === 0 && p > 0.6 || s === 1 || s === 4 || s === 5} />
        <Wire pts={W_OL} color={C.green} on={s === 4} show={s >= 4} />
        <Wire pts={W_OU} color={C.cyan} on={s === 1 || s === 2} />
        <Wire pts={W_UN} color={C.cyan} on={s === 1 || s === 2} />
        <Wire pts={W_NP} color={C.amber} on={s === 1 || s === 2} />
        <Wire pts={W_NY} color={C.green} on={s === 1 || s === 2} />
        <Wire pts={W_REC} color={C.violet} on={s === 5 && p > 0.65} show={s === 5} dashed />

        <Box x={90} y={280} w={120} h={66} icon="📱" label="App" sub="PIN on device" color={C.blue} hot={s === 0 && p < 0.2 || s === 3 && p < 0.2} />
        <Box x={250} y={280} w={120} h={66} icon="🚪" label="Payment API" color={C.cyan} hot={s === 0 && p > 0.15 || s === 3} />
        <Box x={250} y={110} w={150} h={64} db label="Idempotency store" sub={s === 3 ? 'key K1 found' : 'key K1'} color={C.amber} hot={s === 0 && p > 0.4 && p < 0.7 || s === 3 && p > 0.3} />
        <Box x={430} y={280} w={150} h={66} icon="🎼" label="Orchestrator" sub="payment state machine" color={C.violet} hot={s === 1 && p < 0.3 || s === 2 || s === 4} />
        <Box x={430} y={470} w={150} h={66} db label="Ledger" sub="double-entry" color={C.green} show={s >= 4} hot={s === 4} />
        <Box x={600} y={280} w={120} h={66} icon="🔌" label="UPI gateway" sub={brk ? 'breaker OPEN' : 'adapter'} color={brk ? C.red : C.cyan} dead={brk} hot={s === 1 || s === 2} />
        <Box x={760} y={280} w={120} h={66} icon="🔀" label="Switch" sub="central network" color={C.orange} hot={s === 1 || s === 2 && p > 0.3} />
        <Box x={920} y={130} w={110} h={66} icon="🏦" label="Payer bank" sub={bankDead ? 'down' : 'debit'} color={C.amber} dead={bankDead} hot={s === 1 && p > 0.4 && p < 0.7} />
        <Box x={920} y={430} w={110} h={66} icon="🏦" label="Payee bank" sub="credit" color={C.blue} hot={s === 1 && p > 0.5 && p < 0.8} />
        <Box x={600} y={470} w={130} h={58} icon="🧮" label="Reconciler" sub="vs network files" color={C.violet} show={s === 5 && p > 0.5} hot={s === 5 && p > 0.65} />

        <Pill x={430} y={350} text={state} color={stateColor} show size={12.5} />
        <Note x={430} y={372} size={11} color="#7c879d">payment state (saved before and after each call)</Note>

        {s === 0 && (
          <>
            <Packet pts={W_AA} p={p} from={0.05} to={0.2} color={C.blue} label="pay ₹499 · key K1" />
            <Packet pts={W_AI} p={p} from={0.25} to={0.5} color={C.amber} label="insert K1" />
            <Pill x={430} y={90} text="new key → proceed" color={C.green} show={p > 0.55} />
            <Packet pts={W_AO} p={p} from={0.65} to={0.85} color={C.cyan} label="start" />
          </>
        )}
        {s === 1 && (
          <>
            <Packet pts={[...W_OU, ...W_UN.slice(1)]} p={p} from={0.05} to={0.35} color={C.cyan} label="pay request" />
            <Packet pts={W_NP} p={p} from={0.38} to={0.58} color={C.amber} label="debit" />
            <Packet pts={W_NY} p={p} from={0.45} to={0.68} color={C.green} label="credit" />
            <Packet pts={rev([...W_OU, ...W_UN.slice(1)])} p={p} from={0.72} to={0.95} color={C.green} label="success" />
          </>
        )}
        {s === 2 && (
          <>
            <Packet pts={[...W_OU, ...W_UN.slice(1)]} p={p} from={0.02} to={0.22} color={C.cyan} label="pay request" />
            <Cross x={680} y={235} show={p > 0.25 && p < 0.55} />
            <Pill x={610} y={200} text="reply lost / timeout" color={C.red} show={p > 0.25 && p < 0.55} />
            {[0, 1].map((k) => <Packet key={k} pts={[...W_OU, ...W_UN.slice(1)]} p={p} from={0.42 + k * 0.15} to={0.57 + k * 0.15} color={C.amber} label="status?" />)}
            <Packet pts={rev([...W_OU, ...W_UN.slice(1)])} p={p} from={0.72} to={0.92} color={C.green} label="SUCCESS" />
            <Pill x={610} y={430} text="timeout ≠ failure: ask, don’t guess" color={C.amber} show={p > 0.45} />
          </>
        )}
        {s === 3 && (
          <>
            <Packet pts={W_AA} p={p} from={0.05} to={0.2} color={C.blue} label="same key K1" />
            <Packet pts={W_AI} p={p} from={0.25} to={0.45} color={C.amber} label="K1 seen?" />
            <Packet pts={rev(W_AI)} p={p} from={0.5} to={0.7} color={C.green} label="saved result" />
            <Packet pts={rev(W_AA)} p={p} from={0.72} to={0.9} color={C.green} />
            <Pill x={640} y={200} text="nothing reaches the banks: no 2nd debit" color={C.green} show={p > 0.6} size={13} />
          </>
        )}
        {s === 4 && (
          <>
            <Packet pts={W_OL} p={p} from={0.05} to={0.35} color={C.green} label="one transaction" />
            <g style={{ opacity: p > 0.3 ? 1 : 0, transition: 'opacity .4s' }}>
              <rect x={560} y={415} width={370} height={110} rx={14} fill="#0f1324" stroke="rgba(255,255,255,.18)" />
              <Note x={580} y={440} size={12.5} anchor="start" color="#e8ecf6" bold>ledger entries for payment P123</Note>
              <Note x={580} y={467} size={13} anchor="start" color={C.amber}>payer account   −499</Note>
              <Note x={580} y={492} size={13} anchor="start" color={C.green}>payee account   +499</Note>
              <Note x={880} y={492} size={13} anchor="end" color="#fff" bold show={p > 0.6}>sum = 0 ✓</Note>
            </g>
          </>
        )}
        {s === 5 && (
          <>
            <Packet pts={[...W_OU, ...W_UN.slice(1)]} p={p} from={0.02} to={0.14} color={C.cyan} label="pay" />
            <Pill x={640} y={200} text="fail fast, with a clear message" color={C.amber} show={p > 0.4} size={13} />
            <Pill x={300} y={400} text="no pile of doomed requests" color={C.green} show={p > 0.5} />
            <Note x={730} y={520} size={12} show={p > 0.7}>daily: ledger vs network settlement files → fix mismatches</Note>
          </>
        )}
      </g>
    );
  },
};
