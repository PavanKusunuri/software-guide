// Chat domain model: people, contacts, direct chats, groups and unread messages.
class User {
  constructor(id, name) {
    this.id = id; this.name = name;
    this.contacts = new Set(); this.requests = new Set(); this.blocked = new Set();
    this.lastRead = new Map();                            // chatId -> number of the last read message
    this.online = null;                                   // function that delivers to the device
  }
}

class Chat {                                              // direct chats and groups share everything but the rules
  constructor(id, members) { this.id = id; this.members = new Set(members); this.messages = []; }
  add(from, text) {
    if (!this.members.has(from)) throw new Error('not a member');
    const m = { seq: this.messages.length + 1, chat: this.id, from, text };
    this.messages.push(m);
    return m;
  }
}

class ChatService {
  constructor() { this.users = new Map(); this.chats = new Map(); this.groups = 0; }
  register(id, name) {
    if (this.users.has(id)) throw new Error('id is taken');
    const u = new User(id, name); this.users.set(id, u); return u;
  }
  user(id) { const u = this.users.get(id); if (!u) throw new Error(`unknown user ${id}`); return u; }
  chat(id) { const c = this.chats.get(id); if (!c) throw new Error(`unknown chat ${id}`); return c; }

  requestContact(from, to) {
    this.user(from);
    if (this.user(to).blocked.has(from)) return;          // do not tell the sender
    this.user(to).requests.add(from);
  }
  accept(me, other) {
    if (!this.user(me).requests.delete(other)) throw new Error('no request');
    this.user(me).contacts.add(other); this.user(other).contacts.add(me);
  }
  block(me, other) { const u = this.user(me); u.blocked.add(other); u.contacts.delete(other); this.user(other).contacts.delete(me); }

  direct(a, b) {
    if (!this.user(a).contacts.has(b)) throw new Error('not a contact');
    const id = `dm:${JSON.stringify([a, b].sort())}`;     // the same pair always gets the same chat
    if (!this.chats.has(id)) this.chats.set(id, new Chat(id, [a, b]));
    return this.chats.get(id);
  }
  createGroup(owner, members) {
    members.forEach((m) => { if (!this.user(owner).contacts.has(m)) throw new Error(`${m} is not a contact`); });
    const c = new Chat(`group:${++this.groups}`, [owner, ...members]);
    this.chats.set(c.id, c);
    return c;
  }
  send(from, chatId, text) {
    const chat = this.chat(chatId);
    if (chatId.startsWith('dm:')) {
      const other = [...chat.members].find((m) => m !== from);
      if (!this.user(from).contacts.has(other)) throw new Error('not a contact');
    }
    const m = chat.add(from, text);                       // save first ...
    this.user(from).lastRead.set(chatId, m.seq);
    for (const id of chat.members) if (id !== from) this.user(id).online?.(m); // ... then deliver
    return m;
  }
  connect(id, deliver) { this.user(id).online = deliver; return () => { this.user(id).online = null; }; }
  markRead(id, chatId) { this.user(id).lastRead.set(chatId, this.chat(chatId).messages.length); }
  unread(id, chatId) { return this.chat(chatId).messages.length - (this.user(id).lastRead.get(chatId) || 0); }
}
