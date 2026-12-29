const m = new HashMap();
m.set('a', 1).set('b', 2);
check('get returns the stored value', m.get('a') === 1 && m.get('b') === 2);
m.set('a', 9);
check('setting a key again replaces it', m.get('a') === 9 && m.size === 2);
check('missing key gives undefined', m.get('zzz') === undefined && !m.has('zzz'));
m.set('u', undefined);
check('has() sees a stored undefined', m.has('u') && m.get('u') === undefined);
m.set(1, 'number').set('1', 'text');
check('1 and "1" are different keys', m.get(1) === 'number' && m.get('1') === 'text');
check('delete removes once', m.delete('a') === true && m.delete('a') === false && !m.has('a'));

const bad = new HashMap(8, 0.75, () => 42); // every key collides
for (let i = 0; i < 50; i++) bad.set(`k${i}`, i);
check('still correct when all keys collide', Array.from({ length: 50 }, (_, i) => bad.get(`k${i}`) === i).every(Boolean));
check('...but it is one long chain', bad.longestChain === 50);

const big = new HashMap();
for (let i = 0; i < 10000; i++) big.set(`user:${i}`, i);
check('10,000 entries survive growing', big.size === 10000 && big.get('user:0') === 0 && big.get('user:9999') === 9999);
check('load stays at or below 0.75', big.size / big.buckets.length <= 0.75);
check('chains stay short with a good hash', big.longestChain <= 10);
log('buckets:', big.buckets.length, 'longest chain:', big.longestChain);
