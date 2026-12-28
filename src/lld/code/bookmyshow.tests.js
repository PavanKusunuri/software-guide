let now = 0; const clock = () => now;
const show = new SeatBooking(['A1', 'A2', 'A3', 'A4'], 60000, clock);
const a = show.lock('alice', ['A1', 'A2']);
let clash = false; try { show.lock('bob', ['A2', 'A3']); } catch (e) { clash = true; }
check('a locked seat cannot be locked by someone else', clash);
check('failed multi-seat lock is all-or-nothing (A3 stays free)', show.available().includes('A3'));
const booking = show.confirm(a.lockId, 'alice');
check('confirm turns the lock into a booking', booking.seatIds.length === 2 && !show.available().includes('A1'));
check('confirm is idempotent (safe to retry)', show.confirm(a.lockId, 'alice').id === booking.id);
const b = show.lock('bob', ['A3']);
now = 61000;
check('expired locks release the seat', show.available().includes('A3'));
let late = false; try { show.confirm(b.lockId, 'bob'); } catch (e) { late = true; }
check('cannot confirm after the lock expired', late);
const c = show.lock('carol', ['A3', 'A4']);
let wrong = false; try { show.confirm(c.lockId, 'mallory'); } catch (e) { wrong = true; }
check('only the lock owner can confirm', wrong);
show.release(c.lockId);
check('explicit release frees the seats immediately', show.available().includes('A4'));
log('available:', show.available());
