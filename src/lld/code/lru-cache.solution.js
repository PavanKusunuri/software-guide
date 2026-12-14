// LRU cache: Map for O(1) lookup + doubly linked list for O(1) recency updates.
class Node {
  constructor(key, value) { this.key = key; this.value = value; this.prev = null; this.next = null; }
}

class LRUCache {
  constructor(capacity) {
    if (!Number.isInteger(capacity) || capacity < 1) throw new Error('capacity must be a positive integer');
    this.capacity = capacity;
    this.map = new Map();
    // Sentinels remove all null-checks at the ends of the list.
    this.head = new Node(null, null); // most recent after head
    this.tail = new Node(null, null); // least recent before tail
    this.head.next = this.tail;
    this.tail.prev = this.head;
  }
  _unlink(n) { n.prev.next = n.next; n.next.prev = n.prev; }
  _pushFront(n) { n.next = this.head.next; n.prev = this.head; this.head.next.prev = n; this.head.next = n; }
  get(key) {
    const n = this.map.get(key);
    if (!n) return undefined;
    this._unlink(n); this._pushFront(n); // mark as most recently used
    return n.value;
  }
  put(key, value) {
    const existing = this.map.get(key);
    if (existing) { existing.value = value; this._unlink(existing); this._pushFront(existing); return; }
    if (this.map.size === this.capacity) {
      const lru = this.tail.prev; // evict least recently used
      this._unlink(lru); this.map.delete(lru.key);
    }
    const n = new Node(key, value);
    this.map.set(key, n); this._pushFront(n);
  }
  keys() { const out = []; for (let n = this.head.next; n !== this.tail; n = n.next) out.push(n.key); return out; } // newest first
  get size() { return this.map.size; }
}
