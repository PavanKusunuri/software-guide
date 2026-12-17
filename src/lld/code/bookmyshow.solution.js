// Seat booking with temporary locks that expire, all-or-nothing multi-seat holds and idempotent confirmation.
class SeatBooking {
  constructor(seatIds, lockMs = 5 * 60 * 1000, clock = () => Date.now()) {
    this.lockMs = lockMs; this.clock = clock;
    this.seats = new Map(seatIds.map((id) => [id, { state: 'AVAILABLE', lock: null, booking: null }]));
    this.locks = new Map(); this.bookings = new Map(); this.n = 0;
  }
  _expire() { // lazily release expired holds; a background job can do the same in production
    const now = this.clock();
    for (const [id, l] of this.locks) {
      if (l.expiresAt <= now && !l.confirmed) { l.seatIds.forEach((s) => { const seat = this.seats.get(s); if (seat.lock === id) { seat.state = 'AVAILABLE'; seat.lock = null; } }); this.locks.delete(id); }
    }
  }
  available() { this._expire(); return [...this.seats].filter(([, s]) => s.state === 'AVAILABLE').map(([id]) => id); }
  lock(userId, seatIds) { // all seats or none
    this._expire();
    const unique = [...new Set(seatIds)];
    for (const id of unique) {
      const s = this.seats.get(id);
      if (!s) throw new Error('unknown seat ' + id);
      if (s.state !== 'AVAILABLE') throw new Error('seat ' + id + ' is not available');
    }
    const lockId = 'L' + ++this.n;
    unique.forEach((id) => { const s = this.seats.get(id); s.state = 'LOCKED'; s.lock = lockId; });
    this.locks.set(lockId, { userId, seatIds: unique, expiresAt: this.clock() + this.lockMs, confirmed: false });
    return { lockId, expiresAt: this.locks.get(lockId).expiresAt };
  }
  confirm(lockId, userId) { // called after payment succeeds
    const existing = this.bookings.get(lockId);
    if (existing) return existing; // idempotent: a retried confirm returns the same booking
    this._expire();
    const l = this.locks.get(lockId);
    if (!l) throw new Error('lock expired or unknown');
    if (l.userId !== userId) throw new Error('lock belongs to another user');
    l.confirmed = true;
    l.seatIds.forEach((id) => { const s = this.seats.get(id); s.state = 'BOOKED'; });
    const booking = { id: 'B' + lockId, userId, seatIds: l.seatIds };
    this.bookings.set(lockId, booking); return booking;
  }
  release(lockId) { const l = this.locks.get(lockId); if (!l || l.confirmed) return; l.seatIds.forEach((id) => { const s = this.seats.get(id); s.state = 'AVAILABLE'; s.lock = null; }); this.locks.delete(lockId); }
}
