// Without a lock this read-modify-write loses updates.
let unsafe = 0;
const bump = async () => { const v = unsafe; await sleep(1); unsafe = v + 1; };
await Promise.all([bump(), bump(), bump()]);
check('demo: without a lock updates are lost', unsafe === 1);

let safe = 0; const m = new Mutex();
const bumpSafe = () => m.withLock(async () => { const v = safe; await sleep(1); safe = v + 1; });
await Promise.all([bumpSafe(), bumpSafe(), bumpSafe(), bumpSafe()]);
check('with the mutex no update is lost', safe === 4);

const order = []; const m2 = new Mutex();
await Promise.all(['a', 'b', 'c'].map((id) => m2.withLock(async () => { order.push(id + '1'); await sleep(2); order.push(id + '2'); })));
check('critical sections never overlap and run FIFO', order.join() === 'a1,a2,b1,b2,c1,c2');
const m3 = new Mutex();
await m3.withLock(() => { throw new Error('x'); }).catch(() => {});
check('lock is released when the callback throws', m3.locked === false);
const sem = new Semaphore(2); let active = 0, peak = 0;
await Promise.all([1, 2, 3, 4, 5].map(async () => { await sem.acquire(); active++; peak = Math.max(peak, active); await sleep(3); active--; sem.release(); }));
check('semaphore allows N at a time', peak === 2 && sem.free === 2);
