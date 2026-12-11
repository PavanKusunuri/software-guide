// Parking lot: best-fit allocation, injected clock and pluggable pricing.
const SIZE = { small: 1, medium: 2, large: 3 };
const NEEDS = { motorcycle: SIZE.small, car: SIZE.medium, truck: SIZE.large };

class Vehicle { constructor(plate, type) { if (!NEEDS[type]) throw new Error('unknown vehicle type ' + type); this.plate = plate; this.type = type; } }

class Spot {
  constructor(id, floor, size) { this.id = id; this.floor = floor; this.size = size; this.plate = null; }
  canFit(vehicle) { return this.plate === null && this.size >= NEEDS[vehicle.type]; }
}

class HourlyPricing { // Strategy: swap for flat, tiered or weekend pricing without touching ParkingLot
  constructor(rates = { motorcycle: 10, car: 20, truck: 40 }) { this.rates = rates; }
  fee(type, ms) { const hours = Math.max(1, Math.ceil(ms / 3600000)); return hours * this.rates[type]; }
}

class ParkingLot {
  // floors: array of arrays of spot sizes, e.g. [[1,2,2,3],[2,2]]
  constructor(floors, pricing = new HourlyPricing(), clock = () => Date.now()) {
    this.pricing = pricing; this.clock = clock; this.tickets = new Map(); this.byPlate = new Map(); this.nextTicket = 1;
    this.spots = [];
    floors.forEach((sizes, f) => sizes.forEach((size, i) => this.spots.push(new Spot(`F${f + 1}-${i + 1}`, f + 1, size))));
  }
  _findSpot(vehicle) {
    let best = null; // smallest spot that fits, nearest to the entrance (lowest floor, first slot)
    for (const s of this.spots) {
      if (!s.canFit(vehicle)) continue;
      if (!best || s.size < best.size) best = s;
      if (best.size === NEEDS[vehicle.type]) break; // cannot do better than an exact fit
    }
    return best;
  }
  park(vehicle) {
    if (this.byPlate.has(vehicle.plate)) throw new Error('vehicle already parked');
    const spot = this._findSpot(vehicle);
    if (!spot) throw new Error('lot full for ' + vehicle.type);
    spot.plate = vehicle.plate;
    const ticket = { id: 'T' + this.nextTicket++, plate: vehicle.plate, type: vehicle.type, spotId: spot.id, entry: this.clock() };
    this.tickets.set(ticket.id, ticket); this.byPlate.set(vehicle.plate, ticket.id);
    return ticket;
  }
  unpark(ticketId) {
    const t = this.tickets.get(ticketId);
    if (!t) throw new Error('invalid ticket');
    const fee = this.pricing.fee(t.type, this.clock() - t.entry);
    this.spots.find((s) => s.id === t.spotId).plate = null;
    this.tickets.delete(ticketId); this.byPlate.delete(t.plate);
    return { fee, spotId: t.spotId };
  }
  available() { const out = { small: 0, medium: 0, large: 0 }; for (const s of this.spots) if (!s.plate) out[Object.keys(SIZE).find((k) => SIZE[k] === s.size)]++; return out; }
}
