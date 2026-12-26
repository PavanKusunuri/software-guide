// Fixed-size circular queue. head = oldest element, count = number of elements.
class RingBuffer {
  constructor(capacity, { overwrite = false } = {}) {
    if (!Number.isInteger(capacity) || capacity < 1) throw new Error('capacity must be a positive integer');
    this.items = new Array(capacity);
    this.head = 0;
    this.count = 0;
    this.overwrite = overwrite;
  }
  get capacity() { return this.items.length; }
  get isEmpty() { return this.count === 0; }
  get isFull() { return this.count === this.capacity; }
  _index(i) { return (this.head + i) % this.capacity; }   // logical position -> place in the array

  push(x) {
    if (this.isFull) {
      if (!this.overwrite) return false;                  // the caller decides: wait, drop or fail
      this.items[this.head] = x;                          // replace the oldest ...
      this.head = this._index(1);                         // ... and the next one is now the oldest
      return true;
    }
    this.items[this._index(this.count)] = x;
    this.count += 1;
    return true;
  }
  shift() {
    if (this.isEmpty) return undefined;
    const x = this.items[this.head];
    this.items[this.head] = undefined;                    // let the garbage collector free it
    this.head = this._index(1);
    this.count -= 1;
    return x;
  }
  peek() { return this.isEmpty ? undefined : this.items[this.head]; }
  at(i) {                                                 // at(0) oldest, at(-1) newest
    const k = i < 0 ? this.count + i : i;
    return k >= 0 && k < this.count ? this.items[this._index(k)] : undefined;
  }
  * [Symbol.iterator]() { for (let i = 0; i < this.count; i += 1) yield this.at(i); }
}
