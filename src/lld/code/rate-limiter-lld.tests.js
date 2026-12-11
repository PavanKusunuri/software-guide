let t = 0; const clock = () => t;
const tb = new RateLimiter((c) => new TokenBucket({ capacity: 3, refillPerSec: 1 }, c), clock);
check('burst up to capacity is allowed', tb.allow('u') && tb.allow('u') && tb.allow('u'));
check('then requests are rejected', tb.allow('u') === false);
t = 2000;
check('tokens refill with time (2s = 2 tokens)', tb.allow('u') && tb.allow('u') && !tb.allow('u'));
t = 100000;
check('tokens never exceed capacity', [1, 2, 3, 4].map(() => tb.allow('u')).join() === 'true,true,true,false');
check('keys are isolated', tb.allow('other') === true);

t = 0;
const sw = new RateLimiter((c) => new SlidingWindowLog({ limit: 2, windowMs: 1000 }, c), clock);
check('window allows up to the limit', sw.allow('k') && sw.allow('k'));
check('window rejects over the limit', sw.allow('k') === false);
t = 1000;
check('old hits slide out of the window', sw.allow('k') === true);
const weighted = new RateLimiter((c) => new TokenBucket({ capacity: 10, refillPerSec: 0 }, c), clock);
check('requests can have a cost', weighted.allow('x', 7) && !weighted.allow('x', 7) && weighted.allow('x', 3));
