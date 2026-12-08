import { useEffect, useMemo, useState } from 'react';
import { Demo, Seg, Check, Btn, Stat, Meter, Slider } from '../playbook/ui.jsx';
import { CodeBox, Verdict, Outcomes } from './sx.jsx';
import { sha256, hmacSha256, b64url, b64urlDecode, toHex, utf8, fmtDur, entropy } from './util.js';

/* ───────────────────────── 08 · Hashing & encryption ───────────────────────── */
const hasSubtle = typeof crypto !== 'undefined' && !!crypto.subtle;
async function deriveKey(pass) {
  const base = await crypto.subtle.importKey('raw', utf8(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: utf8('demo-salt'), iterations: 20000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
function DiffHex({ a, b }) {
  return <>{[...a].map((c, i) => <span key={i} className={c === b[i] ? '' : 'sx-diff'}>{c}</span>)}</>;
}
export function CryptoToolsDemo() {
  const [tab, setTab] = useState('hash');
  const [a, setA] = useState('hello');
  const [b, setB] = useState('hellp');
  const [msg, setMsg] = useState('Meet at 9pm. Bring the keys.');
  const [encKey, setEncKey] = useState('correct horse');
  const [decKey, setDecKey] = useState('correct horse');
  const [pack, setPack] = useState(null);
  const [dec, setDec] = useState(null);
  const [secret, setSecret] = useState('db_password=Sup3rS3cret');
  const ha = sha256(a); const hb = sha256(b);
  const diff = [...ha].filter((c, i) => c !== hb[i]).length;

  const encrypt = async () => {
    if (!hasSubtle) return;
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await deriveKey(encKey), utf8(msg)));
    setPack({ iv, ct });
  };
  const tamper = () => setPack((p) => { if (!p) return p; const ct = p.ct.slice(); ct[0] ^= 1; return { ...p, ct }; });
  useEffect(() => {
    let dead = false;
    (async () => {
      if (!pack || !hasSubtle) { setDec(null); return; }
      try {
        const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: pack.iv }, await deriveKey(decKey), pack.ct);
        if (!dead) setDec({ ok: true, text: new TextDecoder().decode(pt) });
      } catch { if (!dead) setDec({ ok: false }); }
    })();
    return () => { dead = true; };
  }, [pack, decKey]);

  return (
    <Demo
      stage={<>
        {tab === 'hash' && <>
          <div className="sx-form">
            <label>Input A<input value={a} onChange={(e) => setA(e.target.value)} spellCheck={false} /></label>
            <label>Input B<input value={b} onChange={(e) => setB(e.target.value)} spellCheck={false} /></label>
          </div>
          <CodeBox label="SHA-256(A) — always 64 hex characters, whatever the input size">{ha}</CodeBox>
          <CodeBox label={`SHA-256(B) — ${a === b ? 'identical input → identical hash' : `${diff} of 64 characters differ (highlighted)`}`}><DiffHex a={hb} b={ha} /></CodeBox>
          <p className="pb-flag">A tiny change flips about 94% of the output (the <b>avalanche effect</b>), and there is no function that turns a hash back into the input. Same input → same hash is why hashes work as fingerprints.</p>
        </>}
        {tab === 'encrypt' && (hasSubtle ? <>
          <div className="sx-form">
            <label>Message<input value={msg} onChange={(e) => setMsg(e.target.value)} spellCheck={false} /></label>
            <label>Encryption key (passphrase)<input value={encKey} onChange={(e) => setEncKey(e.target.value)} spellCheck={false} /></label>
            <Btn tone="primary" onClick={encrypt}>🔒 Encrypt (AES-256-GCM)</Btn>
          </div>
          {pack && <CodeBox label={`Ciphertext (hex) · random 96-bit nonce ${toHex(pack.iv)}`}>{toHex(pack.ct)}</CodeBox>}
          <div className="sx-form">
            <label>Decryption key<input value={decKey} onChange={(e) => setDecKey(e.target.value)} spellCheck={false} /></label>
            <Btn small onClick={tamper} disabled={!pack}>🧪 Flip one bit of the ciphertext</Btn>
          </div>
          {pack && dec && <Verdict tone={dec.ok ? 'ok' : 'bad'}>{dec.ok ? `🔓 Decrypted: “${dec.text}”` : '❌ Authentication failed — wrong key or the ciphertext was modified. GCM refuses to return garbage.'}</Verdict>}
          {!pack && <p className="pb-dim small">Press Encrypt, then try a different decryption key.</p>}
        </> : <p className="pb-flag bad">WebCrypto needs a secure (HTTPS/localhost) context — open this page over HTTPS to try encryption.</p>)}
        {tab === 'encode' && <>
          <div className="sx-form one"><label>“Secret” to protect<input value={secret} onChange={(e) => setSecret(e.target.value)} spellCheck={false} /></label></div>
          <CodeBox label="Base64 “protection”" tone="bad">{b64url(secret)}</CodeBox>
          <CodeBox label="Anyone decodes it instantly — no key required" tone="bad">{b64urlDecode(b64url(secret))}</CodeBox>
          <Verdict tone="bad">💥 Encoding is a format change, not security. If you can undo it without a secret, an attacker can too.</Verdict>
        </>}
      </>}
      controls={<>
        <Seg label="Tool" value={tab} onChange={setTab} options={[{ v: 'hash', l: 'Hash' }, { v: 'encrypt', l: 'Encrypt' }, { v: 'encode', l: 'Encode' }]} />
        <p className="pb-dim small">{{ hash: 'One-way. For integrity, fingerprints and (with slow functions) passwords.', encrypt: 'Reversible with the right key. For secrecy.', encode: 'Reversible by anyone. For format only.' }[tab]}</p>
      </>}
      stats={<>
        <Stat label="Reversible?" value={tab === 'hash' ? 'No' : tab === 'encrypt' ? 'Only with key' : 'By anyone'} tone={tab === 'encode' ? 'bad' : 'ok'} />
        <Stat label="Needs a secret key" value={tab === 'encrypt' ? 'Yes' : 'No'} />
        <Stat label="Protects secrecy" value={tab === 'encrypt' ? 'Yes' : tab === 'hash' ? 'n/a' : 'No'} tone={tab === 'encode' ? 'bad' : ''} />
      </>}
      note="Real AES-GCM and SHA-256 run in your browser. Passphrase→key uses PBKDF2 with few iterations here only to keep the demo snappy; real systems use far more (or a KMS)."
    />
  );
}

/* ───────────────────────── 09 · Password hashing ───────────────────────── */
const METHODS = {
  plain: { l: 'Plain text', rate: Infinity, note: 'Nothing to crack — the leak IS the passwords.' },
  fast: { l: 'Fast hash (MD5 / SHA-1 / SHA-256)', rate: 5e10, note: 'Tens of billions of guesses per second on GPUs; rainbow tables apply.' },
  fastSalt: { l: 'Fast hash + unique salt', rate: 5e10, note: 'Kills rainbow tables and shared hashes, but each guess is still lightning fast.' },
  bcrypt: { l: 'bcrypt (cost 12)', rate: 1.4e3, note: 'Deliberately slow; salt built in.' },
  argon2: { l: 'Argon2id (64 MiB, t=3)', rate: 5e2, note: 'Slow and memory-hard; salt built in. Preferred.' },
};
const SETS = { digits: ['Digits only', 10], lower: ['Lowercase letters', 26], alnum: ['Letters + digits', 62], all: ['All printable (95)', 95] };
export function PasswordHashDemo() {
  const [method, setMethod] = useState('fast');
  const [len, setLen] = useState(8);
  const [set, setSet] = useState('lower');
  const [common, setCommon] = useState(false);
  const m = METHODS[method];
  const keyspace = Math.pow(SETS[set][1], len);
  const brute = m.rate === Infinity ? 0 : keyspace / 2 / m.rate;       // average case
  const dict = m.rate === Infinity ? 0 : 1e7 / m.rate;                 // try the 10M most common leaked passwords first
  const secs = common ? Math.min(dict, brute || dict) : brute;
  const tone = secs < 3600 * 24 ? 'bad' : secs < 3.15e7 * 5 ? 'warn' : 'ok';
  const salts = ['9f2c41', 'b07a3e'];
  const stored = (salt) => {
    const pw = 'password123';
    if (method === 'plain') return pw;
    if (method === 'fast') return sha256(pw).slice(0, 40) + '…';
    if (method === 'fastSalt') return `${salt}$${sha256(salt + pw).slice(0, 34)}…`;
    if (method === 'bcrypt') return `$2b$12$${b64url(utf8(salt)).slice(0, 8)}…${sha256(salt + pw).slice(0, 20)}`;
    return `$argon2id$v=19$m=65536,t=3,p=1$${b64url(utf8(salt)).slice(0, 8)}$${sha256(salt + pw).slice(0, 24)}…`;
  };
  const same = stored(salts[0]) === stored(salts[1]);
  return (
    <Demo
      stage={<>
        <Verdict tone={tone}>{tone === 'bad' ? '💥 ' : tone === 'warn' ? '⚠️ ' : '🛡️ '}Attacker with the leaked database cracks a password in about <b>{common ? '' : ''}{method === 'plain' ? 'zero time — it is already readable' : fmtDur(secs)}</b>.</Verdict>
        <Meter value={Math.min(1, Math.max(0, Math.log10(Math.max(secs, 1)) / 10))} max={1} tone={tone} label="Resistance (log scale: instantly → centuries)" right={method === 'plain' ? 'none' : fmtDur(secs)} />
        <div className="sx-split">
          <div><small>Guesses per second (8-GPU rig, illustrative)</small><b className="sx-big">{m.rate === Infinity ? '—' : m.rate >= 1e9 ? `${(m.rate / 1e9).toFixed(0)} billion` : `${m.rate.toLocaleString('en-US')}`}</b></div>
          <div><small>Search space</small><b className="sx-big">{m.rate === Infinity ? '—' : keyspace >= 1e12 ? keyspace.toExponential(1).replace('e+', '×10^') : keyspace.toLocaleString('en-US')}</b></div>
        </div>
        <p className="pb-flag">{m.note}</p>
        <CodeBox label="Two users both chose “password123” — what the database stores" tone={same && method !== 'plain' ? 'bad' : ''}>{`user 1: ${stored(salts[0])}\nuser 2: ${stored(salts[1])}`}</CodeBox>
        <p className="pb-dim small">{same ? 'Identical values: crack one, you have cracked every user who shares it — and a precomputed table works for everyone.' : 'Different values thanks to the per-user salt: each account must be attacked separately. (Hash strings above are illustrative.)'}</p>
      </>}
      controls={<>
        <h4 className="pb-h4">How are passwords stored?</h4>
        <div className="pb-col">{Object.entries(METHODS).map(([k, v]) => <Btn key={k} small tone={method === k ? 'primary' : ''} onClick={() => setMethod(k)}>{v.l}</Btn>)}</div>
        <Slider label="Password length" value={len} min={4} max={16} onChange={setLen} fmt={(v) => `${v} chars`} />
        <Seg label="Characters used" value={set} onChange={setSet} options={Object.entries(SETS).map(([k, v]) => ({ v: k, l: v[0].split(' ')[0] === 'All' ? 'All 95' : v[0].replace(' letters', '') }))} />
        <Check label="Password is in the top-10M leaked list" checked={common} onChange={setCommon} hint="Attackers try these first, whatever its length." />
      </>}
      stats={<>
        <Stat label="Time to crack (avg)" value={method === 'plain' ? 'instant' : fmtDur(secs)} tone={tone} />
        <Stat label="Slowdown vs fast hash" value={m.rate === Infinity ? '—' : `${Math.round(5e10 / m.rate).toLocaleString('en-US')}×`} />
        <Stat label="Salted?" value={method === 'fastSalt' || method === 'bcrypt' || method === 'argon2' ? 'yes' : 'no'} tone={['fastSalt', 'bcrypt', 'argon2'].includes(method) ? 'ok' : 'bad'} />
      </>}
      note="Rates are rough orders of magnitude for a rig of eight modern GPUs — real figures vary with hardware and settings. The lesson is the ratio: slow, memory-hard hashing turns a minutes-long job into years."
    />
  );
}

/* ───────────────────────── 10 · Secure sessions ───────────────────────── */
export function SessionDemo() {
  const [c, setC] = useState({ httpOnly: false, secure: false, same: 'none', rotate: false, expiry: 'never', logout: false });
  const set = (k, v) => setC((o) => ({ ...o, [k]: v }));
  const name = c.secure ? '__Host-sid' : 'sid';
  const age = { idle: 'Max-Age=1800', abs: 'Max-Age=43200', never: 'Expires=Fri, 31 Dec 9999 23:59:59 GMT' }[c.expiry];
  const header = `Set-Cookie: ${name}=Zk3q9…R8w; Path=/${c.httpOnly ? '; HttpOnly' : ''}${c.secure ? '; Secure' : ''}; SameSite=${c.same[0].toUpperCase() + c.same.slice(1)}; ${age}`;
  const out = [
    { name: 'XSS reads document.cookie', hit: !c.httpOnly, detail: c.httpOnly ? 'HttpOnly hides the cookie from JavaScript.' : 'Injected script copies the cookie and sends it away.' },
    { name: 'Sniffing on café Wi-Fi (an http:// link to the site)', hit: !c.secure, detail: c.secure ? 'Secure cookies are never sent over HTTP.' : 'Cookie travels in clear text on the first plain-HTTP request.' },
    { name: 'CSRF from another website', hit: c.same === 'none', detail: c.same === 'none' ? 'Cookie is attached to cross-site requests.' : `SameSite=${c.same} withholds it on cross-site writes.` },
    { name: 'Session fixation (attacker plants a known ID before login)', hit: !c.rotate, detail: c.rotate ? 'A new ID is issued at login, so the planted one is useless.' : 'Same ID before and after login — the attacker is now logged in too.' },
    { name: 'Replay a cookie copied two days ago', hit: c.expiry === 'never', detail: c.expiry === 'never' ? 'The session never expires on the server.' : 'Server-side idle/absolute timeout has already killed it.' },
    { name: 'Replay the cookie after the user logs out', hit: !c.logout, detail: c.logout ? 'Logout destroyed the server-side session.' : 'Logout only deleted the browser copy; the session lives on.' },
  ];
  const hits = out.filter((o) => o.hit).length;
  return (
    <Demo
      stage={<>
        <CodeBox label="The cookie your server sends after login">{header}</CodeBox>
        <Outcomes items={out} />
      </>}
      controls={<>
        <Check label="HttpOnly" checked={c.httpOnly} onChange={(v) => set('httpOnly', v)} hint="Invisible to JavaScript." />
        <Check label="Secure (+ __Host- prefix)" checked={c.secure} onChange={(v) => set('secure', v)} hint="HTTPS only." />
        <Seg label="SameSite" value={c.same} onChange={(v) => set('same', v)} options={[{ v: 'none', l: 'None' }, { v: 'lax', l: 'Lax' }, { v: 'strict', l: 'Strict' }]} />
        <Check label="Regenerate ID on login" checked={c.rotate} onChange={(v) => set('rotate', v)} />
        <Seg label="Server-side expiry" value={c.expiry} onChange={(v) => set('expiry', v)} options={[{ v: 'idle', l: '30 min idle' }, { v: 'abs', l: '12 h' }, { v: 'never', l: 'Never' }]} />
        <Check label="Destroy session on logout" checked={c.logout} onChange={(v) => set('logout', v)} />
      </>}
      stats={<>
        <Stat label="Attacks that work" value={`${hits} / 6`} tone={hits === 0 ? 'ok' : hits <= 2 ? 'warn' : 'bad'} />
        <Stat label="Cookie name" value={name} />
        <Stat label="Score" value={`${Math.round(((6 - hits) / 6) * 100)}%`} tone={hits === 0 ? 'ok' : 'warn'} />
      </>}
      note="Each flag blocks a different attack; none of them replaces the others. The goal: 6 / 6 blocked."
    />
  );
}

/* ───────────────────────── 11 · JWT ───────────────────────── */
const NOW = Math.floor(Date.now() / 1000);
const STRONG = 'f3b9c1e07a5d42189c6e0d7b4a21e85c9d1f6a07b3e84c52';
const WORDS = ['123456', 'password', 'admin', 'changeme', 'secret', 'letmein', 'qwerty', 'jwt-secret'];
const enc = (o) => b64url(JSON.stringify(o));
const sign = (h, p, key) => b64url(hmacSha256(key, `${h}.${p}`));
function makeToken(header, payload, key) {
  const h = enc(header); const p = enc(payload);
  return `${h}.${p}.${key == null ? '' : sign(h, p, key)}`;
}
function verifyJwt(token, mode, key) {
  try {
    const [h, p, s] = token.split('.');
    const header = JSON.parse(b64urlDecode(h)); const claims = JSON.parse(b64urlDecode(p));
    if (mode === 'naive') {
      if (header.alg === 'none') return { ok: true, claims, why: 'Server trusted the token’s own header: alg “none” means “no signature needed”.' };
      if (header.alg !== 'HS256') return { ok: false, why: 'Unsupported algorithm.' };
      if (sign(h, p, key) !== s) return { ok: false, why: 'Signature does not match.' };
      return { ok: true, claims, why: 'Signature valid. (This server never checks expiry or issuer.)' };
    }
    if (header.alg !== 'HS256') return { ok: false, why: `Rejected: algorithm “${header.alg}” is not the one this server accepts.` };
    if (sign(h, p, key) !== s) return { ok: false, why: 'Rejected: signature does not match the payload.' };
    if (claims.exp <= NOW) return { ok: false, why: 'Rejected: token has expired.' };
    if (claims.iss !== 'auth.example.com') return { ok: false, why: 'Rejected: wrong issuer.' };
    return { ok: true, claims, why: 'Signature, algorithm, expiry and issuer all check out.' };
  } catch { return { ok: false, why: 'Malformed token.' }; }
}
const HDR = { alg: 'HS256', typ: 'JWT' };
const CLAIMS = { sub: 'maya', role: 'user', iss: 'auth.example.com', exp: NOW + 900 };
export function JwtDemo() {
  const [mode, setMode] = useState('strict');
  const [weak, setWeak] = useState(true);
  const [atk, setAtk] = useState(null);
  const key = weak ? 'secret' : STRONG;
  const legit = useMemo(() => makeToken(HDR, CLAIMS, key), [key]);
  const attack = (kind) => {
    if (kind === 'tamper') {
      const [h, , s] = legit.split('.');
      setAtk({ kind, label: 'Edit payload to role: admin, keep the old signature', token: `${h}.${enc({ ...CLAIMS, role: 'admin' })}.${s}` });
    } else if (kind === 'none') setAtk({ kind, label: 'Header alg: “none”, role: admin, empty signature', token: makeToken({ alg: 'none', typ: 'JWT' }, { ...CLAIMS, role: 'admin' }, null) });
    else if (kind === 'expired') setAtk({ kind, label: 'Replay a validly-signed token that expired last week', token: makeToken(HDR, { ...CLAIMS, exp: NOW - 7 * 86400 }, key) });
    else {
      const [h, p, s] = legit.split('.');
      const found = WORDS.find((w) => sign(h, p, w) === s);
      setAtk(found
        ? { kind, label: `Brute-force: secret recovered offline → “${found}”. Forge a new admin token.`, token: makeToken(HDR, { ...CLAIMS, role: 'admin' }, found) }
        : { kind, label: `Brute-force: 0 of ${WORDS.length} sample secrets matched (a real attack tries billions — a 48-byte random secret is out of reach).`, token: null });
    }
  };
  const res = atk?.token ? verifyJwt(atk.token, mode, key) : null;
  const parts = (t) => t.split('.');
  const colour = ['sx-h', 'sx-p', 'sx-s'];
  const dec = (s) => { try { return JSON.stringify(JSON.parse(b64urlDecode(s)), null, 1); } catch { return ''; } };
  const show = atk?.token || legit;
  return (
    <Demo
      stage={<>
        <div className="sx-token" aria-label="JWT">{parts(show).map((s, i) => <span key={i} className={colour[i]}>{s || '(empty)'}{i < 2 ? '.' : ''}</span>)}</div>
        <div className="sx-split">
          <CodeBox label="Header (Base64URL, not secret)">{dec(parts(show)[0])}</CodeBox>
          <CodeBox label="Payload (readable by anyone)">{dec(parts(show)[1])}</CodeBox>
        </div>
        <p className="pb-hintline">{atk ? <>Attack: <b>{atk.label}</b></> : 'Showing the legitimate token issued to Maya. Pick an attack →'}</p>
        {atk && (atk.token
          ? <Verdict tone={res.ok && res.claims.role === 'admin' ? 'bad' : res.ok ? 'warn' : 'ok'}>{res.ok ? (res.claims.role === 'admin' ? '💥 ACCEPTED as admin. ' : '⚠️ Accepted. ') : '🛡️ '}{res.why}</Verdict>
          : <Verdict tone="ok">🛡️ The secret survived the guess list — no forged token possible.</Verdict>)}
      </>}
      controls={<>
        <Seg label="Server verification" value={mode} onChange={setMode} options={[{ v: 'naive', l: 'Naive' }, { v: 'strict', l: 'Strict' }]} />
        <Seg label="Signing secret" value={weak ? 'weak' : 'strong'} onChange={(v) => { setWeak(v === 'weak'); setAtk(null); }} options={[{ v: 'weak', l: '“secret”' }, { v: 'strong', l: '48 random bytes' }]} />
        <h4 className="pb-h4">Attacks</h4>
        <div className="pb-col">
          <Btn small onClick={() => attack('tamper')}>✏️ Tamper payload</Btn>
          <Btn small onClick={() => attack('none')}>🕳️ Forge alg: none</Btn>
          <Btn small onClick={() => attack('brute')}>🔨 Brute-force the secret</Btn>
          <Btn small onClick={() => attack('expired')}>⌛ Replay expired token</Btn>
          <Btn small onClick={() => setAtk(null)}>↩ Show legit token</Btn>
        </div>
      </>}
      stats={<>
        <Stat label="Verifier" value={mode === 'strict' ? 'pins alg, checks exp/iss' : 'trusts header, no exp'} tone={mode === 'strict' ? 'ok' : 'bad'} />
        <Stat label="Secret strength" value={weak ? 'guessable' : 'strong'} tone={weak ? 'bad' : 'ok'} />
        <Stat label="Last attack" value={!atk ? '—' : !atk.token ? 'failed' : res.ok ? 'ACCEPTED' : 'rejected'} tone={!atk ? '' : !atk.token || !res.ok ? 'ok' : 'bad'} />
      </>}
      note="Signatures are real HMAC-SHA256 computed in your browser. Note: with a guessable secret even the strict server loses — it cannot tell a forged token from a genuine one."
    />
  );
}

/* ───────────────────────── 12 · OAuth ───────────────────────── */
const OAUTH_STEPS = [
  ['App → browser', 'Redirect to the authorization server with client_id, scope, state and code_challenge.'],
  ['User ↔ auth server', 'The user logs in and approves the scopes — only ever at the provider, never at the app.'],
  ['Auth server → app', 'Browser is redirected to the exact redirect_uri with a short-lived code and the same state.'],
  ['App checks state', 'It compares state with the value it stored. A mismatch means the callback is not from this login attempt.'],
  ['App → token endpoint', 'Back-channel POST: code + code_verifier (+ client authentication). Only the real client knows the verifier.'],
  ['App → API', 'The app calls the API with a short-lived access token limited to the approved scopes.'],
];
export function OAuthDemo() {
  const [o, setO] = useState({ pkce: false, state: false, exact: false, narrow: false });
  const [step, setStep] = useState(0);
  const set = (k, v) => setO((x) => ({ ...x, [k]: v }));
  const out = [
    { name: 'Authorization-code interception (malicious app, leaked log)', hit: !o.pkce, detail: o.pkce ? 'Attacker has the code but not the PKCE verifier — the token endpoint refuses it.' : 'Attacker redeems the stolen code for a token.' },
    { name: 'Login CSRF (victim is silently logged into the attacker’s account)', hit: !o.state, detail: o.state ? 'Callback state does not match the stored value — rejected.' : 'The app accepts any callback, so the attacker’s code is linked to the victim’s session.' },
    { name: 'redirect_uri tampering via an open redirect', hit: !o.exact && !o.pkce, detail: o.exact ? 'Provider requires an exact match, so the code never leaves.' : o.pkce ? 'The code leaks to evil.test, but PKCE makes it unusable — still fix the redirect.' : 'The code is delivered to evil.test and redeemed.' },
    { name: 'Stolen access token used against your API', hit: !o.narrow, detail: o.narrow ? 'Scope is “profile” only — attacker can read a name and email.' : 'Scope is “mail drive contacts” — attacker reads mail, downloads files, exports contacts.' },
  ];
  const hits = out.filter((x) => x.hit).length;
  return (
    <Demo
      stage={<>
        <div className="sx-steps">
          <small>Authorization Code flow — step through it</small>
          {OAUTH_STEPS.map(([t, d], i) => <div key={t} className={i < step ? 'done' : i === step ? 'now' : ''}><span>{i + 1}</span><div><b>{t}</b><br />{d}</div></div>)}
          <div className="pb-row"><Btn small onClick={() => setStep((s) => Math.min(s + 1, OAUTH_STEPS.length))}>Next step ▶</Btn><Btn small onClick={() => setStep(0)}>Restart</Btn></div>
        </div>
        <CodeBox label="Authorize request">{`GET /authorize?response_type=code&client_id=photo-print\n  &redirect_uri=${o.exact ? 'https://app.example.com/callback' : 'https://app.example.com/…  (any path accepted)'}\n  &scope=${o.narrow ? 'profile' : 'mail drive contacts'}${o.state ? '\n  &state=Xy7…random' : ''}${o.pkce ? '\n  &code_challenge=E9Me…&code_challenge_method=S256' : ''}`}</CodeBox>
        <Outcomes items={out} />
      </>}
      controls={<>
        <Check label="PKCE (code_challenge / verifier)" checked={o.pkce} onChange={(v) => set('pkce', v)} />
        <Check label="Random state, verified" checked={o.state} onChange={(v) => set('state', v)} />
        <Check label="Exact redirect_uri match" checked={o.exact} onChange={(v) => set('exact', v)} />
        <Check label="Minimal scopes" checked={o.narrow} onChange={(v) => set('narrow', v)} />
      </>}
      stats={<>
        <Stat label="Attacks that work" value={`${hits} / 4`} tone={hits === 0 ? 'ok' : hits < 3 ? 'warn' : 'bad'} />
        <Stat label="Flow" value="Auth code" sub="never implicit" />
        <Stat label="Protections on" value={`${Object.values(o).filter(Boolean).length} / 4`} tone={Object.values(o).every(Boolean) ? 'ok' : 'warn'} />
      </>}
      note="Each protection answers a specific attack. Turn them all on and rerun — the happy path is unchanged for real users; only the attacks stop working."
    />
  );
}

/* ───────────────────────── 13 · Secrets management ───────────────────────── */
const awsKey = 'AKIA' + 'IOSFODNN7EXAMPLE';
const stripeKey = 'sk_' + 'test_' + '4eC39HqLyjWDarjtT1zdp7dc';
const ghToken = 'ghp' + '_' + 'a1B2c3D4e5F6g7H8i9J0k1L2m3N4o5P6q7R8';
const LEAKY = `// config.js  (committed to Git)
export const config = {
  db: 'postgres://admin:Sup3rS3cret!@prod-db.example.com/app',
  awsAccessKeyId: '${awsKey}',
  stripeKey: '${stripeKey}',
  githubToken: '${ghToken}',
  appSecret: 'Zk93LmQ7vB2xN8rT5wYc1HdE4jUa6PfS',
};`;
const FIXED = `// config.js  (no secret values — safe to commit)
const need = (k) => { if (!process.env[k]) throw new Error('missing ' + k); return process.env[k]; };
export const config = {
  db: need('DATABASE_URL'),
  awsRole: 'arn:aws:iam::123456789012:role/app',   // workload identity, no static key
  stripeKey: need('STRIPE_KEY'),
  githubToken: need('GITHUB_TOKEN'),
  appSecret: need('APP_SECRET'),
};`;
const RULES = [
  { id: 'AWS access key', re: /AKIA[0-9A-Z]{16}/g },
  { id: 'Stripe API key', re: /sk_(?:live|test)_[0-9a-zA-Z]{24}/g },
  { id: 'GitHub token', re: /gh[pousr]_[A-Za-z0-9]{36}/g },
  { id: 'Private key block', re: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g },
  { id: 'Password in connection URL', re: /[a-z]+:\/\/[^\s:@'"]+:[^\s@'"]+@[^\s/'"]+/g },
];
function scan(text) {
  const found = [];
  text.split('\n').forEach((line, i) => {
    RULES.forEach((r) => { (line.match(r.re) || []).forEach((m) => found.push({ line: i + 1, type: r.id, val: m })); });
    const g = line.match(/(?:secret|token|key|password|passwd)\w*\s*[:=]\s*['"]([^'"\s]{16,})['"]/i);
    if (g && entropy(g[1]) > 3.5 && !found.some((f) => f.line === i + 1 && f.val.includes(g[1]))) found.push({ line: i + 1, type: 'High-entropy secret', val: g[1] });
  });
  return found;
}
const mask = (v) => `${v.slice(0, 4)}${'•'.repeat(Math.min(12, Math.max(4, v.length - 4)))}`;
export function SecretsDemo() {
  const [text, setText] = useState(LEAKY);
  const [hook, setHook] = useState(false);
  const [msg, setMsg] = useState(null);
  const found = useMemo(() => scan(text), [text]);
  const commit = () => {
    if (hook && found.length) setMsg({ tone: 'ok', t: `🛡️ Pre-commit hook blocked the commit: ${found.length} secret${found.length > 1 ? 's' : ''} detected. Nothing left your machine.` });
    else if (found.length) setMsg({ tone: 'bad', t: `💥 Pushed. Public-repo scrapers test new commits within minutes. ${found.length} credential${found.length > 1 ? 's are' : ' is'} now compromised — deleting the commit later does NOT help; you must rotate every one.` });
    else setMsg({ tone: 'ok', t: '✅ Pushed: no secret values in the code. Real values arrive at runtime from the secret manager.' });
  };
  return (
    <Demo
      stage={<>
        <textarea className="sx-area code" rows={11} value={text} onChange={(e) => { setText(e.target.value); setMsg(null); }} spellCheck={false} aria-label="Source file" />
        <div className="pb-row">
          <Btn small onClick={() => { setText(LEAKY); setMsg(null); }}>Load leaky file</Btn>
          <Btn small onClick={() => { setText(FIXED); setMsg(null); }}>🔧 Fix it (use env vars)</Btn>
          <Btn tone="primary" onClick={commit}>git commit && git push</Btn>
        </div>
        {msg && <Verdict tone={msg.tone}>{msg.t}</Verdict>}
        <ul className="pb-log">
          {found.length ? found.map((f, i) => <li key={i} className="bad">Line {f.line} · <b>{f.type}</b> · <code>{mask(f.val)}</code></li>) : <li className="ok">Scanner found no secrets in this file.</li>}
        </ul>
      </>}
      controls={<>
        <Check label="Pre-commit secret scanner (gitleaks)" checked={hook} onChange={(v) => { setHook(v); setMsg(null); }} hint="Blocks commits that contain keys." />
        <p className="pb-dim small">All keys here are fake documentation examples, assembled at runtime. Edit the file and paste your own patterns to test the scanner.</p>
      </>}
      stats={<>
        <Stat label="Secrets in file" value={found.length} tone={found.length ? 'bad' : 'ok'} />
        <Stat label="Pre-commit hook" value={hook ? 'on' : 'off'} tone={hook ? 'ok' : 'warn'} />
        <Stat label="If pushed" value={found.length ? 'ROTATE ALL' : 'safe'} tone={found.length ? 'bad' : 'ok'} />
      </>}
      note="Scanners combine known key formats with entropy checks. They catch mistakes — they do not replace a secret manager, rotation and short-lived credentials."
    />
  );
}

/* ───────────────────────── 14 · IAM & least privilege ───────────────────────── */
const PERMS = [
  { id: 'uploads_read', l: 'Read objects in uploads bucket', caps: ['read-uploads'] },
  { id: 'thumbs_write', l: 'Write objects to thumbnails bucket', caps: ['write-thumbs'] },
  { id: 's3_read_all', l: 'Read ALL buckets', caps: ['read-uploads', 'read-all'] },
  { id: 's3_write_all', l: 'Write / delete in ALL buckets', caps: ['write-thumbs', 'write-all'] },
  { id: 'rds', l: 'Full access to databases (rds:*)', caps: ['database'] },
  { id: 'secrets', l: 'Read ALL secrets', caps: ['secrets'] },
  { id: 'ec2', l: 'Manage servers (ec2:*)', caps: ['ec2'] },
  { id: 'iam', l: 'Manage identities (iam:*)', caps: ['iam'] },
  { id: 'admin', l: 'AdministratorAccess (*:*)', caps: ['read-uploads', 'write-thumbs', 'read-all', 'write-all', 'database', 'secrets', 'ec2', 'iam'] },
];
const CAPS = {
  'read-all': ['Read every customer file in every bucket', 15],
  'write-all': ['Overwrite or delete data in every bucket (ransomware)', 20],
  database: ['Dump or drop the production databases', 25],
  secrets: ['Read every password and API key in the vault', 20],
  ec2: ['Launch servers for crypto-mining on your bill', 15],
  iam: ['Create a new admin user and lock you out', 30],
};
const PRESETS = { none: [], least: ['uploads_read', 'thumbs_write'], lazy: ['s3_read_all', 's3_write_all', 'secrets'], admin: ['admin'] };
export function IamDemo() {
  const [sel, setSel] = useState(['admin']);
  const [attacked, setAttacked] = useState(false);
  const caps = new Set(PERMS.filter((p) => sel.includes(p.id)).flatMap((p) => p.caps));
  const works = caps.has('read-uploads') && caps.has('write-thumbs');
  const extra = Object.keys(CAPS).filter((c) => caps.has(c));
  const blast = Math.min(100, extra.reduce((a, c) => a + CAPS[c][1], 0));
  const toggle = (id) => { setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id])); setAttacked(false); };
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">The <b>thumbnail service</b> only needs to read <i>uploads</i> and write <i>thumbnails</i>. Choose its permissions, then simulate a compromise.</p>
        <div className="pb-row">{Object.entries(PRESETS).map(([k, v]) => <Btn key={k} small onClick={() => { setSel(v); setAttacked(false); }}>{{ none: 'No access', least: 'Least privilege', lazy: 'Lazy wide', admin: 'Admin (*:*)' }[k]}</Btn>)}</div>
        <div className="sx-perms">{PERMS.map((p) => <label key={p.id} className={sel.includes(p.id) ? 'on' : ''}><input type="checkbox" checked={sel.includes(p.id)} onChange={() => toggle(p.id)} />{p.l}</label>)}</div>
        <Meter value={blast} max={100} label="Blast radius if this service is compromised" right={`${blast} / 100`} />
        <div className="pb-row"><Btn tone="primary" onClick={() => setAttacked(true)}>😈 Attacker takes over the service</Btn></div>
        {attacked && (
          <ul className="pb-log">
            {extra.length ? extra.map((c) => <li key={c} className="bad">💥 {CAPS[c][0]}</li>) : <li className="ok">🛡️ Attacker can only read uploads and write thumbnails — which is exactly what the service did anyway.</li>}
          </ul>
        )}
      </>}
      stats={<>
        <Stat label="Service still works" value={works ? 'yes' : 'NO — missing access'} tone={works ? 'ok' : 'bad'} />
        <Stat label="Blast radius" value={`${blast} / 100`} tone={blast === 0 ? 'ok' : blast < 40 ? 'warn' : 'bad'} />
        <Stat label="Extra powers" value={extra.length} tone={extra.length ? 'bad' : 'ok'} />
      </>}
      note="The goal is the intersection: the service works AND the extra powers are zero. Anything beyond that is risk you carry for convenience."
    />
  );
}
