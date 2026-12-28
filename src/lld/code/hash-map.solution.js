// Hash map with separate chaining and automatic growth.
class HashMap {
  constructor(capacity = 8, maxLoad = 0.75, hash = HashMap.hash) {
    this.buckets = Array.from({ length: capacity }, () => []);
    this.maxLoad = maxLoad;
    this.hash = hash;
    this.size = 0;
  }
  // FNV-1a over type + text, so that 1 and '1' are different keys.
  static hash(key) {
    let h = 2166136261;
    for (const ch of `${typeof key}:${String(key)}`) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
    return h >>> 0; // unsigned 32-bit number
  }
  _bucket(key, buckets = this.buckets) { return buckets[this.hash(key) % buckets.length]; }
  _entry(key) { return this._bucket(key).find((e) => Object.is(e.key, key)); }

  set(key, value) {
    const e = this._entry(key);
    if (e) { e.value = value; return this; }              // existing key: replace, size stays
    if ((this.size + 1) / this.buckets.length > this.maxLoad) this._grow();
    this._bucket(key).push({ key, value });
    this.size += 1;
    return this;
  }
  get(key) { return this._entry(key)?.value; }
  has(key) { return this._entry(key) !== undefined; }     // tells "missing" from "stored undefined"
  delete(key) {
    const b = this._bucket(key);
    const i = b.findIndex((e) => Object.is(e.key, key));
    if (i < 0) return false;
    b[i] = b[b.length - 1]; b.pop();                      // order inside a bucket does not matter
    this.size -= 1;
    return true;
  }
  _grow() {
    const next = Array.from({ length: this.buckets.length * 2 }, () => []);
    for (const e of this) this._bucket(e.key, next).push(e); // every key may land in a new bucket
    this.buckets = next;
  }
  * [Symbol.iterator]() { for (const b of this.buckets) yield* b; }
  get longestChain() { return Math.max(...this.buckets.map((b) => b.length)); }
}
