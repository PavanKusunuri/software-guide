// Ride booking. A trip is a state machine; matching and pricing are strategies.
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y); // km on a flat map; a real app asks a routing service

const NEXT = {                     // state -> action -> next state. Everything that is not here is not allowed.
  requested: { accept: 'accepted', cancel: 'cancelled' },
  accepted: { arrive: 'arrived', cancel: 'cancelled' },
  arrived: { start: 'started', cancel: 'cancelled' },
  started: { finish: 'finished' },
  finished: {}, cancelled: {},
};
class Trip {
  constructor(id, riderId, from, to, quoteCents) { Object.assign(this, { id, riderId, from, to, quoteCents, state: 'requested', driverId: null, feeCents: 0, history: ['requested'] }); }
  move(action) {
    const next = NEXT[this.state][action];
    if (!next) throw new Error(`cannot ${action} a trip that is ${this.state}`);
    this.state = next; this.history.push(next);
  }
}

const nearestFirst = (drivers, from) => [...drivers].sort((a, b) => distance(a.at, from) - distance(b.at, from));
const standardFare = ({ km, surge }) => Math.round((250 + 120 * km) * surge); // cents: base price plus price per km
const surgeFrom = (waiting, free) => (free === 0 ? 2 : Math.min(2, Math.max(1, waiting / free)));

class RideService {
  constructor({ match = nearestFirst, fare = standardFare, maxKm = 5, offers = 3 } = {}) {
    Object.assign(this, { match, fare, maxKm, offers });
    this.drivers = new Map(); this.trips = new Map(); this.nextId = 1;
  }
  addDriver(id, at, type = 'car') { this.drivers.set(id, { id, at, type, tripId: null }); }
  moveDriver(id, at) { this.drivers.get(id).at = at; }
  _free(from, type) { return [...this.drivers.values()].filter((d) => !d.tripId && d.type === type && distance(d.at, from) <= this.maxKm); }

  request(riderId, from, to, type = 'car') {
    if ([...this.trips.values()].some((t) => t.riderId === riderId && !['finished', 'cancelled'].includes(t.state))) throw new Error('you already have a trip');
    const free = this._free(from, type);
    const waiting = [...this.trips.values()].filter((t) => t.state === 'requested').length + 1;
    // The price is fixed now, so the rider pays what they agreed to.
    const trip = new Trip(this.nextId++, riderId, from, to, this.fare({ km: distance(from, to), surge: surgeFrom(waiting, free.length) }));
    this.trips.set(trip.id, trip);
    return { trip, offeredTo: this.match(free, from).slice(0, this.offers).map((d) => d.id) };
  }
  // Several drivers get the offer; the first to accept wins. In SQL: UPDATE trips SET driver_id = ? WHERE id = ? AND state = 'requested'.
  accept(tripId, driverId) {
    const t = this.trips.get(tripId), d = this.drivers.get(driverId);
    if (t.state !== 'requested' || d.tripId) return false;
    t.move('accept'); t.driverId = driverId; d.tripId = tripId;
    return true;
  }
  act(tripId, action) {
    const t = this.trips.get(tripId), late = t.state === 'arrived';
    t.move(action);
    if (action === 'cancel' && late) t.feeCents = 300;             // the driver is already waiting at the door
    if (action === 'finish') { t.feeCents = t.quoteCents; this.drivers.get(t.driverId).at = t.to; }
    if (['finished', 'cancelled'].includes(t.state) && t.driverId) this.drivers.get(t.driverId).tripId = null;
    return t;
  }
}
