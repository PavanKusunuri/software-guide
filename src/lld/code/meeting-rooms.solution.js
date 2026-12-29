// Room booking. Times are numbers (minutes). An interval is [start, end): the end is free again, so 9-10 and 10-11 fit.
class Room {
  constructor(name, seats, equipment = []) { this.name = name; this.seats = seats; this.equipment = new Set(equipment); this.bookings = []; } // always sorted by start
  // Binary search: position of the first booking that starts at or after `t`.
  _at(t) { let lo = 0, hi = this.bookings.length; while (lo < hi) { const m = (lo + hi) >> 1; if (this.bookings[m].start < t) lo = m + 1; else hi = m; } return lo; }
  isFree(start, end) {
    const i = this._at(start), prev = this.bookings[i - 1], next = this.bookings[i];
    return (!prev || prev.end <= start) && (!next || next.start >= end);   // only two neighbours can clash
  }
  add(b) { this.bookings.splice(this._at(b.start), 0, b); }
  remove(b) { this.bookings.splice(this.bookings.indexOf(b), 1); }
}

// Which free room? A strategy, so another rule is another function.
const smallestFit = (rooms) => rooms.reduce((best, r) => (!best || r.seats < best.seats ? r : best), null);

class RoomScheduler {
  constructor(rooms, choose = smallestFit) { this.rooms = rooms; this.choose = choose; this.byId = new Map(); this.nextId = 1; }
  available({ start, end, people, needs = [] }) {
    if (!(start < end)) throw new Error('the end must be after the start');
    return this.rooms.filter((r) => r.seats >= people && needs.every((n) => r.equipment.has(n)) && r.isFree(start, end));
  }
  book(request) {
    const room = this.choose(this.available(request));
    if (!room) return null;
    const b = { id: this.nextId++, room: room.name, start: request.start, end: request.end, by: request.by };
    room.add(b); this.byId.set(b.id, { b, room });
    return b;
  }
  cancel(id, by) {
    const x = this.byId.get(id);
    if (!x) return false;
    if (x.b.by !== by) throw new Error('only the organiser can cancel');
    x.room.remove(x.b); this.byId.delete(id);
    return true;
  }
  // All or nothing: a weekly meeting is booked for every date, or not at all.
  bookSeries(request, everyMin, times) {
    const done = [];
    for (let k = 0; k < times; k++) {
      const b = this.book({ ...request, start: request.start + k * everyMin, end: request.end + k * everyMin });
      if (!b) { done.forEach((d) => this.cancel(d.id, request.by)); return null; }
      done.push(b);
    }
    return done;
  }
  // The earliest start at or after request.start. Only "now" and the ends of bookings can be the answer.
  nextFree(request) {
    const length = request.end - request.start;
    const starts = [request.start, ...this.rooms.flatMap((r) => r.bookings.map((b) => b.end)).filter((t) => t > request.start)].sort((a, b) => a - b);
    return starts.find((start) => this.available({ ...request, start, end: start + length }).length) ?? null;
  }
}
