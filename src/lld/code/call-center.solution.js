// Calls go to the lowest free level that may handle them; others wait in order.
const LEVELS = ['agent', 'manager', 'director'];

class Employee {
  constructor(name, level) { this.name = name; this.level = level; this.call = null; }
  get isFree() { return this.call === null; }
}

class Call {
  constructor(id, minLevel = 0) { this.id = id; this.minLevel = minLevel; this.status = 'new'; this.employee = null; }
}

class CallCenter {
  constructor(staff) {
    this.staff = staff.map(([name, level]) => {
      if (!LEVELS.includes(level)) throw new Error(`unknown level ${level}`);
      return new Employee(name, LEVELS.indexOf(level));
    });
    this.waiting = LEVELS.map(() => []);                  // one queue per minimum level
  }
  dispatch(call) {
    const e = this.staff.filter((x) => x.isFree && x.level >= call.minLevel).sort((a, b) => a.level - b.level)[0];
    if (e) this._connect(e, call);
    else { call.status = 'waiting'; this.waiting[call.minLevel].push(call); }
    return e || null;
  }
  finish(call) {
    if (call.status !== 'active') throw new Error('call is not active');
    call.status = 'done';
    this._release(call.employee);
  }
  escalate(call) {                                        // the employee cannot solve it
    if (call.status !== 'active') throw new Error('call is not active');
    const e = call.employee;
    if (e.level === LEVELS.length - 1) throw new Error('already at the highest level');
    call.minLevel = e.level + 1; call.employee = null;
    const next = this.dispatch(call);                     // first find help for the caller ...
    if (!next) { this.waiting[call.minLevel].pop(); this.waiting[call.minLevel].unshift(call); } // ... they do not start at the end again
    this._release(e);                                     // ... then take the next waiting call
    return next;
  }
  _connect(e, call) { e.call = call; call.employee = e; call.status = 'active'; }
  _release(e) {
    e.call = null;
    // The most difficult calls first: fewer people can take them.
    for (let l = e.level; l >= 0; l -= 1) {
      const next = this.waiting[l].shift();
      if (next) { this._connect(e, next); return; }
    }
  }
  get waitingCount() { return this.waiting.reduce((s, q) => s + q.length, 0); }
}
