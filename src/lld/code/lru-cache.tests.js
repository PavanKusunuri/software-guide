const c = new LRUCache(2);
c.put('a', 1); c.put('b', 2);
check('get returns stored value', c.get('a') === 1);
c.put('c', 3); // evicts b (a was just used)
check('least recently used key is evicted', c.get('b') === undefined && c.get('a') === 1 && c.get('c') === 3);
c.put('a', 10);
check('updating a key keeps size and refreshes recency', c.size === 2 && c.get('a') === 10 && c.keys()[0] === 'a');
const one = new LRUCache(1); one.put('x', 1); one.put('y', 2);
check('capacity 1 keeps only the newest', one.get('x') === undefined && one.get('y') === 2);
let threw = false; try { new LRUCache(0); } catch (e) { threw = true; }
check('invalid capacity is rejected', threw);
const big = new LRUCache(1000); for (let i = 0; i < 5000; i++) big.put(i, i);
check('never exceeds capacity', big.size === 1000 && big.get(4999) === 4999 && big.get(3999) === undefined);
log('order newest -> oldest:', c.keys());
