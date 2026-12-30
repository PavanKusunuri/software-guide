// Send one message through the channels a user wants. Channels are strategies; retry and fallback live in one place.
class TemporaryError extends Error {}   // worth trying again: timeout, 503
class PermanentError extends Error {}   // trying again is useless: wrong number, unsubscribed

class Templates {
  constructor() { this.map = new Map(); }
  add(name, text) { this.map.set(name, text); return this; }
  render(name, data) {
    const text = this.map.get(name);
    if (!text) throw new Error(`no template ${name}`);
    return text.replace(/\{(\w+)\}/g, (_, k) => { if (!(k in data)) throw new Error(`missing value: ${k}`); return data[k]; });
  }
}

class Preferences {
  constructor() { this.byUser = new Map(); }
  set(userId, { channels, muted = [] }) { this.byUser.set(userId, { channels, muted: new Set(muted) }); }
  channelsFor(userId, category) {
    const p = this.byUser.get(userId) || { channels: ['email'], muted: new Set() };
    // Security messages ignore "mute": nobody may switch off a login warning.
    return category !== 'security' && p.muted.has(category) ? [] : p.channels;
  }
}

class Notifier {
  // channels: { name: { send(userId, text): Promise } }
  constructor({ channels, templates, preferences, attempts = 3, baseDelayMs = 100, wait = sleep }) {
    Object.assign(this, { channels, templates, preferences, attempts, baseDelayMs, wait });
    this.sent = new Map();   // message id -> promise of the result, so duplicates share one delivery
  }
  notify(message) { // { id, userId, category, template, data }
    if (!this.sent.has(message.id)) this.sent.set(message.id, this._deliver(message));
    return this.sent.get(message.id);
  }
  async _deliver({ userId, category, template, data }) {
    const text = this.templates.render(template, data);
    const names = this.preferences.channelsFor(userId, category);
    if (!names.length) return { status: 'muted' };
    const errors = [];
    for (const name of names) {                    // the user's order; the next one is the fallback
      try { await this._withRetry(() => this.channels[name].send(userId, text)); return { status: 'sent', via: name, errors }; }
      catch (e) { errors.push(`${name}: ${e.message}`); }
    }
    return { status: 'failed', errors };           // in production: dead-letter queue and an alert
  }
  async _withRetry(fn) {
    for (let n = 1; ; n++) {
      try { return await fn(); }
      catch (e) {
        if (!(e instanceof TemporaryError) || n >= this.attempts) throw e;
        await this.wait(this.baseDelayMs * 2 ** (n - 1));   // 100, 200, 400 ms; add jitter in production
      }
    }
  }
}
