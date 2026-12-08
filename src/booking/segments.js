// Bus (and train) inventory: one physical seat can be sold several times on one trip,
// as long as the journeys do not overlap. Each leg between stops is one bit.

export const STOPS = ['Hyderabad', 'Suryapet', 'Vijayawada', 'Rajahmundry', 'Visakhapatnam'];
export const LEGS = STOPS.length - 1;
export const BUS_SEATS = 12;
export const FULL = (1 << LEGS) - 1;

// from/to are stop indexes, from < to. Boards at `from`, leaves at `to`, so leg `to` stays free.
export const maskFor = (from, to) => (((1 << (to - from)) - 1) << from);
export const isFree = (seatMask, journey) => (seatMask & journey) === 0;
export const bits = (mask) => Array.from({ length: LEGS }, (_, i) => (mask >> i) & 1);
export const bitString = (mask) => bits(mask).join('');

// `trips` mode "whole" = sell the seat for the entire route no matter where you get off.
export const claimFor = (from, to, mode) => (mode === 'whole' ? FULL : maskFor(from, to));

export const emptyBus = () => Array.from({ length: BUS_SEATS }, () => []);
export const seatMask = (passengers, mode) => passengers.reduce((m, p) => m | claimFor(p.from, p.to, mode), 0);

// Feed the same stream of travellers to a bus and see how many get a seat.
export function fill(requests, mode) {
  const bus = emptyBus();
  let served = 0;
  for (const r of requests) {
    const claim = claimFor(r.from, r.to, mode);
    // best fit: prefer the already-busiest seat that can still take this journey
    let best = -1;
    let bestLoad = -1;
    bus.forEach((passengers, i) => {
      const m = seatMask(passengers, mode);
      const load = bits(m).reduce((a, b) => a + b, 0);
      if (isFree(m, claim) && load > bestLoad) {
        best = i;
        bestLoad = load;
      }
    });
    if (best >= 0) {
      bus[best].push(r);
      served += 1;
    }
  }
  return { bus, served };
}

export function makeRequests(n, rand) {
  return Array.from({ length: n }, () => {
    const from = Math.floor(rand() * LEGS);
    const to = from + 1 + Math.floor(rand() * (LEGS - from));
    return { from, to };
  });
}
