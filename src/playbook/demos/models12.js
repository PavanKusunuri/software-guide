/* The logic behind the simulator for lesson 148: one order, with or without a workflow engine. */
export const ORDER = [
  { id: 'reserve', label: 'Reserve stock' },
  { id: 'charge', label: 'Charge the card' },
  { id: 'wait', label: 'Wait two days for the warehouse' },
  { id: 'ship', label: 'Ship the parcel' },
  { id: 'email', label: 'Send the email' },
];

export function runOrder({ engine = true, crashAt = 0, recorded = true, idempotent = true, shipFails = false }) {
  const log = [];
  const say = (text, tone = '') => log.push({ id: log.length, text, tone });
  const handled = new Set();                 // keys the outside services have already seen
  let charges = 0;
  let emails = 0;
  const end = (status) => ({ status, charges, emails, refunds: status === 'refunded' ? 1 : 0, log });

  const act = ({ id, label }) => {
    if (idempotent && handled.has(id)) { say(`${label}: same key as before, so the service ignores it`, 'ok'); return; }
    handled.add(id);
    if (id === 'charge') charges += 1;
    if (id === 'email') emails += 1;
    say(label);
  };

  for (const [i, step] of ORDER.entries()) {
    if (step.id === 'ship' && shipFails) {
      say('Ship the parcel: fails three times, so give up', 'bad');
      say('Compensate: refund the card', 'warn');
      say('Compensate: release the stock', 'warn');
      return end('refunded');
    }
    act(step);
    if (crashAt !== i + 1) continue;
    if (!engine) {
      say('💥 The process dies. Its progress was only in memory, so nothing carries on.', 'bad');
      return end('stuck');
    }
    // a timer belongs to the engine, so it is always on record
    const onRecord = recorded || step.id === 'wait';
    say(`💥 The worker dies ${onRecord ? 'after' : 'before'} this step was recorded`, 'bad');
    say('A new worker reads the history and carries on', 'ok');
    if (!onRecord) act(step);
  }
  say('Order complete', 'ok');
  return end('completed');
}
