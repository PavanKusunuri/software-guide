const r = new RingBuffer(3);
check('starts empty', r.isEmpty && r.shift() === undefined && r.peek() === undefined);
r.push('a'); r.push('b'); r.push('c');
check('full after 3 pushes', r.isFull);
check('a full buffer refuses a push', r.push('d') === false && [...r].join('') === 'abc');
check('first in, first out', r.shift() === 'a' && r.shift() === 'b');
r.push('d'); r.push('e'); // wraps around the end of the array
check('wraps around and keeps the order', [...r].join('') === 'cde');
check('at() counts from both ends', r.at(0) === 'c' && r.at(-1) === 'e' && r.at(5) === undefined);

const last = new RingBuffer(3, { overwrite: true });
for (let i = 1; i <= 7; i++) last.push(i);
check('overwrite keeps the newest 3', [...last].join(',') === '5,6,7');

// compare with a plain array over many random steps
const q = new RingBuffer(5); const model = []; let same = true;
for (let i = 0; i < 5000; i++) {
  if (Math.random() < 0.55) { const ok = q.push(i); if (ok !== (model.length < 5)) same = false; if (ok) model.push(i); }
  else if (q.shift() !== model.shift()) same = false;
  if ([...q].join() !== model.join()) same = false;
}
check('behaves like a simple queue in 5,000 random steps', same);
let threw = false; try { new RingBuffer(0); } catch (e) { threw = true; }
check('capacity 0 is rejected', threw);
log('last three:', [...last]);
