// Stock for a shop. A customer who checks out gets the goods reserved for a few minutes, then pays or loses them.
class Inventory {
  constructor({ now = () => Date.now(), holdMs = 10 * 60 * 1000 } = {}) {
    this.now = now; this.holdMs = holdMs;
    this.stock = new Map();         // sku -> { onHand, reserved }   available = onHand - reserved
    this.reservations = new Map();  // order id -> { items, state: active|confirmed|released|expired, expiresAt }
  }
  receive(sku, qty) {
    if (!Number.isInteger(qty) || qty <= 0) throw new Error('quantity must be a positive whole number');
    const s = this.stock.get(sku) || { onHand: 0, reserved: 0 };
    s.onHand += qty; this.stock.set(sku, s);
  }
  available(sku) { this.sweep(); const s = this.stock.get(sku); return s ? s.onHand - s.reserved : 0; }

  // All items or none. The order id makes a retry harmless.
  reserve(orderId, items) {                       // items: { sku: qty }
    this.sweep();
    const old = this.reservations.get(orderId);
    if (old) return { ok: old.state === 'active' || old.state === 'confirmed', state: old.state };
    const wanted = Object.entries(items);
    if (!wanted.length || wanted.some(([, q]) => !Number.isInteger(q) || q <= 0)) throw new Error('bad quantity');
    const missing = wanted.filter(([sku, q]) => { const s = this.stock.get(sku); return !s || s.onHand - s.reserved < q; }).map(([sku]) => sku);
    if (missing.length) return { ok: false, missing };
    for (const [sku, q] of wanted) this.stock.get(sku).reserved += q;
    this.reservations.set(orderId, { items: { ...items }, state: 'active', expiresAt: this.now() + this.holdMs });
    return { ok: true, state: 'active' };
  }
  confirm(orderId) { return this._finish(orderId, 'confirmed', (s, q) => { s.reserved -= q; s.onHand -= q; }); } // paid: it leaves the shelf
  release(orderId) { return this._finish(orderId, 'released', (s, q) => { s.reserved -= q; }); }                 // cancelled: back for sale
  // One place for every state change, so a reservation can end only once.
  _finish(orderId, to, change) {
    this.sweep();
    const r = this.reservations.get(orderId);
    if (!r) return false;
    if (r.state !== 'active') return r.state === to; // doing it again is fine, changing your mind is not
    this._apply(r, to, change);
    return true;
  }
  _apply(r, to, change) { for (const [sku, q] of Object.entries(r.items)) change(this.stock.get(sku), q); r.state = to; }
  // Called before each operation, so an old hold never blocks a sale. A timer may call it too.
  sweep() { for (const r of this.reservations.values()) if (r.state === 'active' && this.now() >= r.expiresAt) this._apply(r, 'expired', (s, q) => { s.reserved -= q; }); }
}
