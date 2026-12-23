// Async bounded blocking queue (producer/consumer). put() waits when full, take() waits when empty.
// JavaScript is single-threaded, so no locks are needed: waiting is a queue of promise resolvers.
class BoundedQueue {
  constructor(capacity) { this.cap = capacity; this.items = []; this.takers = []; this.putters = []; }
  async put(item) {
    if (this.takers.length) { this.takers.shift()(item); return; } // a consumer is already waiting: hand over directly
    if (this.items.length < this.cap) { this.items.push(item); return; }
    await new Promise((resolve) => this.putters.push(() => { this.items.push(item); resolve(); })); // back-pressure: producer waits
  }
  async take() {
    if (this.items.length) {
      const v = this.items.shift();
      if (this.putters.length) this.putters.shift()(); // space freed: wake one waiting producer
      return v;
    }
    return new Promise((resolve) => this.takers.push(resolve)); // consumer waits
  }
  get size() { return this.items.length; }
}
