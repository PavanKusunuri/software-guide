// Elevator system: each car uses the SCAN (elevator) algorithm; a dispatcher assigns hall calls by cost.
const IDLE = 'IDLE', UP = 'UP', DOWN = 'DOWN';

class Elevator {
  constructor(id, floors = 10) { this.id = id; this.floors = floors; this.floor = 0; this.dir = IDLE; this.stops = new Set(); this.log = []; }
  addStop(floor) {
    if (floor < 0 || floor >= this.floors) throw new Error('invalid floor');
    if (floor !== this.floor) this.stops.add(floor);
  }
  _hasAbove() { return [...this.stops].some((f) => f > this.floor); }
  _hasBelow() { return [...this.stops].some((f) => f < this.floor); }
  step() { // advance the simulation by one tick (one floor)
    if (this.stops.size === 0) { this.dir = IDLE; return; }
    // SCAN: keep going the same way while there is work ahead, otherwise reverse.
    if (this.dir === UP && !this._hasAbove()) this.dir = DOWN;
    else if (this.dir === DOWN && !this._hasBelow()) this.dir = UP;
    else if (this.dir === IDLE) this.dir = this._hasAbove() ? UP : DOWN;
    this.floor += this.dir === UP ? 1 : -1;
    if (this.stops.delete(this.floor)) this.log.push(this.floor); // doors open here
    if (this.stops.size === 0) this.dir = IDLE;
  }
  // Estimated ticks to serve a hall call at `floor` wanting to go `want` (UP/DOWN).
  cost(floor, want) {
    if (this.dir === IDLE) return Math.abs(this.floor - floor);
    const onTheWay = (this.dir === UP && floor >= this.floor && want === UP) || (this.dir === DOWN && floor <= this.floor && want === DOWN);
    if (onTheWay) return Math.abs(this.floor - floor); // pick up while passing
    return this.stops.size * 2 + Math.abs(this.floor - floor); // otherwise wait for the current sweep to finish
  }
}

class ElevatorSystem {
  constructor(count, floors) { this.cars = Array.from({ length: count }, (_, i) => new Elevator(i, floors)); }
  call(floor, want) { // hall button pressed
    const car = this.cars.reduce((best, c) => (c.cost(floor, want) < best.cost(floor, want) ? c : best));
    car.addStop(floor); return car.id;
  }
  select(carId, floor) { this.cars[carId].addStop(floor); } // button pressed inside the car
  tick(n = 1) { for (let i = 0; i < n; i++) this.cars.forEach((c) => c.step()); }
}
