// Rate limiter library: one interface, two algorithms, per-key state, injectable clock for testing.
class TokenBucket {
  constructor({ capacity, refillPerSec }, clock) { this.cap = capacity; this.rate = refillPerSec; this.clock = clock; this.tokens = capacity; this.last = clock(); }
  allow(cost = 1) {
    const now = this.clock();
    this.tokens = Math.min(this.cap, this.tokens + ((now - this.last) / 1000) * this.rate); // lazy refill, no timer thread
    this.last = now;
    if (this.tokens >= cost) { this.tokens -= cost; return true; }
    return false;
  }
}
class SlidingWindowLog {
  constructor({ limit, windowMs }, clock) { this.limit = limit; this.windowMs = windowMs; this.clock = clock; this.hits = []; }
  allow() {
    const now = this.clock();
    while (this.hits.length && this.hits[0] <= now - this.windowMs) this.hits.shift(); // drop expired hits
    if (this.hits.length >= this.limit) return false;
    this.hits.push(now); return true;
  }
}

class RateLimiter {
  constructor(factory, clock = () => Date.now()) { this.factory = factory; this.clock = clock; this.buckets = new Map(); }
  allow(key, cost) {
    if (!this.buckets.has(key)) this.buckets.set(key, this.factory(this.clock)); // state is per key (user, IP, API key)
    return this.buckets.get(key).allow(cost);
  }
}
