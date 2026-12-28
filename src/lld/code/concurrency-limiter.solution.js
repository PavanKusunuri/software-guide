// Run many async tasks with at most `limit` in flight (like p-limit). Results keep input order.
class Limiter {
  constructor(limit) { this.limit = limit; this.active = 0; this.waiting = []; this.peak = 0; }
  run(task) {
    return new Promise((resolve, reject) => {
      const start = async () => {
        this.active++; this.peak = Math.max(this.peak, this.active);
        let ok = false, value;
        try { value = await task(); ok = true; } catch (e) { value = e; } // a sync throw becomes a rejection too
        this.active--;
        const next = this.waiting.shift();
        if (next) next(); // always release the slot, even when the task failed
        ok ? resolve(value) : reject(value);
      };
      if (this.active < this.limit) start(); else this.waiting.push(start);
    });
  }
}
const mapLimit = (items, limit, fn) => { const l = new Limiter(limit); return Promise.all(items.map((x, i) => l.run(() => fn(x, i)))); };
const settleLimit = (items, limit, fn) => { const l = new Limiter(limit); return Promise.allSettled(items.map((x, i) => l.run(() => fn(x, i)))); };
