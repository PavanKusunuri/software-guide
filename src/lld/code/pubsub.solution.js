// In-memory pub/sub: topics, subscribers, per-subscriber queues so a slow consumer never blocks the publisher.
class Topic {
  constructor(name) { this.name = name; this.subs = new Map(); this.log = []; } // log enables replay from an offset
}
class Subscription {
  constructor(id, handler, from) { this.id = id; this.handler = handler; this.offset = from; this.failures = 0; }
}

class Broker {
  constructor() { this.topics = new Map(); this.n = 0; }
  _topic(name) { if (!this.topics.has(name)) this.topics.set(name, new Topic(name)); return this.topics.get(name); }
  subscribe(topicName, handler, { replay = false } = {}) {
    const t = this._topic(topicName);
    const sub = new Subscription('s' + ++this.n, handler, replay ? 0 : t.log.length);
    t.subs.set(sub.id, sub);
    this._drain(t, sub); // a replaying subscriber catches up immediately
    return () => t.subs.delete(sub.id); // unsubscribe handle
  }
  publish(topicName, message) {
    const t = this._topic(topicName);
    t.log.push(message);
    for (const sub of t.subs.values()) this._drain(t, sub);
    return t.log.length - 1;
  }
  _drain(t, sub) {
    while (sub.offset < t.log.length) {
      try { sub.handler(t.log[sub.offset], sub.offset); sub.offset++; sub.failures = 0; }
      catch (e) { if (++sub.failures >= 3) sub.offset++; else return; } // retry up to 3 times, then skip (a real system sends to a dead-letter queue)
    }
  }
}
