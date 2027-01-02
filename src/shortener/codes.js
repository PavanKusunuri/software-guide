// Three ways to turn something into a short code. Used by the code lab; pure functions only.
export const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function base62(value, length = 7) {
  let n = BigInt(value);
  let out = '';
  do {
    out = ALPHABET[Number(n % 62n)] + out;
    n /= 62n;
  } while (n > 0n);
  return out.padStart(length, '0');
}

// FNV-1a with an extra mixing step, so that similar inputs give unrelated outputs
export function hash64(text) {
  let h = 0xcbf29ce484222325n;
  for (const byte of new TextEncoder().encode(text)) h = BigInt.asUintN(64, (h ^ BigInt(byte)) * 0x100000001b3n);
  h = BigInt.asUintN(64, (h ^ (h >> 30n)) * 0xbf58476d1ce4e5b9n);
  h = BigInt.asUintN(64, (h ^ (h >> 27n)) * 0x94d049bb133111ebn);
  return h ^ (h >> 31n);
}

export const hashCode = (url, salt = 0, length = 7) => base62(hash64(salt ? `${url}#${salt}` : url) % 62n ** BigInt(length), length);

// A small Feistel network: it reorders 0 .. 62^7-1 so that every number still gets its own code,
// but neighbouring numbers no longer look alike. Teaching version, not a security control.
const HALF = 21n;
const MASK = (1n << HALF) - 1n;
const KEYS = [0x2f91a3n, 0x7c1d55n, 0x13b8e7n, 0x66a04bn];
const SPACE7 = 62n ** 7n;

function feistel(n) {
  let left = n >> HALF;
  let right = n & MASK;
  for (const key of KEYS) [left, right] = [right, left ^ (((right * 0x5851f42d4c957f2dn + key) >> 17n) & MASK)];
  return (left << HALF) | right;
}

export function scramble(value) {
  let x = BigInt(value);
  // 2^42 is a little bigger than 62^7, so walk on until the result is a valid code
  do x = feistel(x); while (x >= SPACE7);
  return x;
}
