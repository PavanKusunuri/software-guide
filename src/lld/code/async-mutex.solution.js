// Async mutex and semaphore. `await` can interleave tasks between lines, so read-modify-write needs a lock.
class Mutex {
  constructor() { this.locked = false; this.queue = []; }
  acquire() {
    if (!this.locked) { this.locked = true; return Promise.resolve(); }
    return new Promise((resolve) => this.queue.push(resolve)); // FIFO fairness
  }
  release() {
    const next = this.queue.shift();
    if (next) next(); // hand the lock straight to the next waiter (stays locked)
    else this.locked = false;
  }
  async withLock(fn) { await this.acquire(); try { return await fn(); } finally { this.release(); } } // finally = never leak the lock
}
class Semaphore {
  constructor(n) { this.free = n; this.queue = []; }
  async acquire() { if (this.free > 0) { this.free--; return; } await new Promise((r) => this.queue.push(r)); }
  release() { const next = this.queue.shift(); if (next) next(); else this.free++; }
}
