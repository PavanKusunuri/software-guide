const at = (h, m = 0) => h * 60 + m;
const s = new RoomScheduler([new Room('Small', 4), new Room('Big', 12, ['screen'])]);
const ask = (from, to, people, by = 'asha', needs = []) => ({ start: from, end: to, people, by, needs });

const a = s.book(ask(at(9), at(10), 3));
check('the smallest room that fits is chosen', a.room === 'Small');
check('meetings back to back are fine', s.book(ask(at(10), at(11), 3)).room === 'Small');
const b = s.book(ask(at(9, 30), at(10, 30), 3));
check('an overlap goes to another room', b.room === 'Big');
check('no room left: null, not a double booking', s.book(ask(at(9, 45), at(10, 15), 2)) === null);
check('equipment and size are respected', s.available(ask(at(14), at(15), 2, 'x', ['screen'])).map((r) => r.name).join() === 'Big' && s.available(ask(at(14), at(15), 13)).length === 0);
check('the next free time is found', s.nextFree(ask(at(9, 45), at(10, 15), 2)) === at(10, 30));
let denied = false; try { s.cancel(a.id, 'ben'); } catch { denied = true; }
check('only the organiser can cancel', denied && s.cancel(a.id, 'asha') && s.cancel(a.id, 'asha') === false);
check('a cancelled time is free again', s.book(ask(at(9), at(10), 3)).room === 'Small');
const day = 24 * 60, before = s.byId.size;
s.book(ask(at(9) + 2 * day, at(10) + 2 * day, 12));
check('a series is booked completely or not at all', s.bookSeries(ask(at(9), at(10), 12, 'cho'), day, 3) === null && s.byId.size === before + 1);

// Compare with a simple, obviously correct version on random bookings.
const fast = new RoomScheduler([new Room('R', 5)]), slow = []; let same = true;
for (let i = 0; i < 3000; i++) {
  const start = (i * 7919) % 5000, end = start + 1 + ((i * 31) % 40);
  const free = slow.every((x) => x.end <= start || x.start >= end);
  if (!!fast.book(ask(start, end, 1)) !== free) same = false;
  if (free) slow.push({ start, end });
}
check('3,000 random requests give the same answers as checking every booking', same);
