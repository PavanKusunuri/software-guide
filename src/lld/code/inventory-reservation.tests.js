let time = 0;
const inv = new Inventory({ now: () => time, holdMs: 1000 });
inv.receive('phone', 2); inv.receive('case', 5);

check('a reservation lowers what others can buy', inv.reserve('o1', { phone: 1, case: 2 }).ok && inv.available('phone') === 1 && inv.available('case') === 3);
const r = inv.reserve('o2', { case: 1, phone: 2 });
check('all or nothing: no case is taken when the phones are missing', r.ok === false && r.missing.join() === 'phone' && inv.available('case') === 3);
inv.reserve('o1', { phone: 1, case: 2 });
check('a retry with the same order id reserves nothing more', inv.available('phone') === 1);
check('payment removes the goods', inv.confirm('o1') && inv.stock.get('phone').onHand === 1 && inv.stock.get('phone').reserved === 0);
check('confirming twice is harmless', inv.confirm('o1') === true && inv.stock.get('phone').onHand === 1);
check('a paid order cannot be released', inv.release('o1') === false && inv.available('phone') === 1);

inv.reserve('o3', { phone: 1 });
check('the last one is taken', inv.available('phone') === 0);
time = 1000;
check('after the time limit it is for sale again', inv.available('phone') === 1);
check('a late payment is refused, so we can refund it', inv.confirm('o3') === false && inv.available('phone') === 1);
inv.reserve('o4', { phone: 1 }); inv.release('o4');
check('cancelling gives it back', inv.available('phone') === 1 && inv.release('o4') === true && inv.available('phone') === 1);

const hot = new Inventory(); hot.receive('ticket', 10);
const won = Array.from({ length: 50 }, (_, i) => hot.reserve(`u${i}`, { ticket: 1 })).filter((x) => x.ok).length;
check('50 buyers, 10 tickets: exactly 10 win', won === 10 && hot.available('ticket') === 0);
