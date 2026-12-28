import { C, Box, Wire, Packet, Pill, Note, Cross, curve } from '../../arch/engine.jsx';

const H = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9';
const P = 'eyJzdWIiOiI3Iiwicm9sZSI6InVzZXIiLCJleHAiOjE3NjAwMDAwMDB9';
const SIG = 'x_0iAODR94v-gbeDDGP4VYydfQpv8CKMl7RK6eoAMeI';

const CL = { x: 100, y: 330 };
const LOGIN = { x: 470, y: 95 };
const DB = { x: 860, y: 95 };
const API = { x: 470, y: 505 };

const LOGIN_REQ = curve([160, 300], [260, 130], [370, 100]);
const LOGIN_RES = curve([370, 125], [250, 215], [160, 310]);
const TO_DB = curve([575, 95], [700, 95], [790, 95]);
const API_REQ = curve([160, 365], [260, 480], [370, 500]);
const API_RES = curve([370, 520], [240, 520], [150, 372]);

/* the three coloured parts of a JWT */
const parts = [
  { key: 'h', color: C.red, text: H, w: 170, name: 'HEADER', note: '{ alg: "HS256" }' },
  { key: 'p', color: C.violet, text: P, w: 250, name: 'PAYLOAD (claims)', note: '{ sub: 7, role: "user", exp }' },
  { key: 's', color: C.cyan, text: SIG, w: 200, name: 'SIGNATURE', note: 'HMAC(secret, header.payload)' },
];
const TOTAL = parts.reduce((a, b) => a + b.w, 0) + 12;

function Token({ x, y, show = [true, true, true], tamper, bad, scale = 1, dim }) {
  let cx = -TOTAL / 2;
  return (
    <g className="ax-t" style={{ transform: `translate(${x}px, ${y}px) scale(${scale})`, opacity: dim ? 0.35 : 1 }}>
      {parts.map((pt, i) => {
        const left = cx;
        cx += pt.w + 6;
        const t = tamper && pt.key === 'p';
        const c = t ? C.amber : pt.color;
        return (
          <g key={pt.key} className="ax-t" style={{ opacity: show[i] ? 1 : 0, transform: `scale(${show[i] ? 1 : 0.6})`, transformOrigin: `${left + pt.w / 2}px 0px` }}>
            <rect x={left} y={-17} width={pt.w} height={34} rx="9" fill="#0f1324" stroke={c} strokeWidth="1.8" />
            <rect x={left} y={-17} width={pt.w} height={34} rx="9" fill={c} opacity=".12" />
            <text x={left + pt.w / 2} y={5} textAnchor="middle" fontSize="11" fontFamily="ui-monospace, Menlo, monospace" fill="#f4f6fb">
              {t ? 'eyJzdWIiOiI3Iiwicm9sZSI6Im…' : pt.text.length * 6.6 > pt.w - 12 ? `${pt.text.slice(0, Math.floor((pt.w - 28) / 6.6))}…` : pt.text}
            </text>
            <text x={left + pt.w / 2} y={-26} textAnchor="middle" fontSize="10.5" fontWeight="800" letterSpacing="1" fill={c}>{t ? 'PAYLOAD (edited!)' : pt.name}</text>
            <text x={left + pt.w / 2} y={36} textAnchor="middle" fontSize="11.5" fill={t ? C.amber : '#aab3c7'} fontFamily="ui-monospace, Menlo, monospace">{t ? '{ role: "admin" } ← changed' : pt.note}</text>
            {i < 2 && <text x={left + pt.w + 3} y={5} textAnchor="middle" fontSize="15" fontWeight="800" fill="#6f7b92">.</text>}
          </g>
        );
      })}
      {bad && <Cross x={TOTAL / 2 - 130} y={0} show />}
    </g>
  );
}

export default {
  steps: [
    { title: 'The problem: HTTP forgets you', text: 'Every HTTP request arrives as a stranger. The server can’t tell that this request is from the same user who logged in a second ago. We need a way to prove “it’s me” on every call, without sending the password each time.', dur: 7 },
    { title: 'Log in once', text: 'The client sends email + password to POST /login over HTTPS. The server looks the user up and compares the password against the stored hash (bcrypt/argon2). Passwords are never stored or compared as plain text.', dur: 7 },
    { title: 'The server signs a token', text: 'On success the server builds a JSON Web Token: a header, a payload of claims (who you are, when it expires), and a signature made with a secret key only the server knows. Three parts joined by dots.', dur: 9 },
    { title: 'The client keeps the token', text: 'The token is returned to the client, which stores it (in memory, or an httpOnly cookie). From now on it is the user’s “wristband”: show it, and you are in.' },
    { title: 'Send it with every request', text: 'The client attaches the token to each call, usually as the header  Authorization: Bearer <token>. No password, no server-side session needed.' },
    { title: 'The server verifies the signature', text: 'Middleware recomputes the signature using its secret and compares. It also checks exp. If both pass, the payload is trusted and req.user is set. No database lookup: that is why JWTs are “stateless”.', dur: 8 },
    { title: 'Tampering is detected', text: 'An attacker edits the payload to role: admin. But they can’t recompute the signature without the secret, so the signature no longer matches and the server answers 401. The payload is readable but not forgeable.', dur: 8 },
    { title: 'Short life + refresh token', text: 'Access tokens expire fast (e.g. 15 min) so a stolen one is only briefly useful. When it expires, the client trades a longer-lived refresh token for a new access token, and the user stays logged in.', dur: 9 },
    { title: 'Signed is not secret', text: 'Anyone can base64-decode a JWT payload. Never put passwords or private data in it. Send over HTTPS only, keep the signing secret out of git, and remember a JWT can’t be “un-issued” before it expires unless you keep a deny-list.', dur: 9 },
  ],

  draw({ s, p }) {
    const hasToken = s >= 3 && s !== 7;
    const showParts = s < 2 ? [false, false, false] : s === 2 ? [p > 0.12, p > 0.38, p > 0.64] : [true, true, true];
    const tokenX = 520;
    const tamper = s === 6;
    const expiry = s === 7 ? Math.max(0, 1 - p * 1.6) : 1;

    return (
      <g>
        {/* wires */}
        <Wire pts={LOGIN_REQ} color={C.pink} on={s === 1} />
        <Wire pts={LOGIN_RES} color={C.green} on={s === 3} />
        <Wire pts={TO_DB} color={C.amber} on={s === 1 && p > 0.4} show={s <= 2} dashed />
        <Wire pts={API_REQ} color={C.pink} on={s === 0 || s === 4 || s === 5 || s === 6 || (s === 7 && p < 0.55)} show={s !== 1 && s !== 2 && s !== 3 && s !== 8} />
        <Wire pts={API_RES} color={C.green} on={(s === 5 && p > 0.7) || (s === 0 && p > 0.5)} show={s === 0 || s === 5} />

        {/* actors */}
        <Box x={CL.x} y={CL.y} w={150} h={90} icon="🧑‍💻" label="Client" sub={hasToken ? '🎫 holds the token' : s === 7 && p > 0.7 ? '🎫 new token' : 'browser / app'} color={C.pink} hot={s === 3 && p > 0.7} />
        <Box x={LOGIN.x} y={LOGIN.y} w={210} h={72} icon="🔑" label="POST /login" sub="verifies, then signs" color={C.green} hot={(s === 1 && p > 0.5) || s === 2} />
        <Box x={DB.x} y={DB.y} w={120} h={82} db icon="🗄️" label="Users DB" sub="password hash" color={C.amber} hot={s === 1 && p > 0.5 && p < 0.9} />
        <Box x={API.x} y={API.y} w={210} h={72} icon="🛡️" label="GET /profile" sub="verify-token middleware" color={C.violet} hot={s === 5 && p > 0.1 && p < 0.85} dead={s === 6 && p > 0.6} />

        {/* the token */}
        {s >= 2 && s !== 8 && s !== 7 && <Token x={tokenX} y={s === 2 ? 270 : 280} show={showParts} tamper={tamper && p > 0.2} bad={tamper && p > 0.6} />}

        {/* expiry bar */}
        {s === 7 && (
          <g>
            <Token x={500} y={250} />
            <rect x={190} y={300} width={620} height={14} rx="7" fill="rgba(255,255,255,.1)" />
            <rect x={190} y={300} width={620 * expiry} height={14} rx="7" fill={expiry > 0.3 ? C.green : C.red} style={{ transition: 'fill .3s' }} />
            <text x={190} y={338} fontSize="12.5" fill="#aab3c7">access token · exp in {Math.ceil(expiry * 15)} min</text>
            <text x={810} y={338} fontSize="12.5" fill={p > 0.65 ? C.red : '#6f7b92'} textAnchor="end">{p > 0.65 ? 'expired → 401' : 'valid'}</text>
          </g>
        )}
        {s === 8 && (
          <g>
            <Token x={500} y={215} />
            <g className="ax-t" style={{ transform: 'translate(500px, 345px)' }}>
              <rect x="-250" y="-44" width="500" height="88" rx="14" fill="#0f1324" stroke={C.amber} strokeWidth="1.6" />
              <text x="-232" y="-18" fontSize="12" fontWeight="800" fill={C.amber} letterSpacing="1">🔓 anyone can decode the payload (it is just base64)</text>
              <text x="-232" y="6" fontSize="13" fontFamily="ui-monospace, Menlo, monospace" fill="#f4f6fb">{'{ "sub": "7", "role": "user", "exp": 1760000000 }'}</text>
              <text x="-232" y="30" fontSize="12" fill="#9aa4b8">signature stops edits · it does not hide anything</text>
            </g>
            <Pill x={250} y={450} text="✗ no passwords in the payload" color={C.red} show={p > 0.25} />
            <Pill x={500} y={450} text="✓ HTTPS only" color={C.green} show={p > 0.45} />
            <Pill x={730} y={450} text="✓ short expiry" color={C.green} show={p > 0.65} />
            <Pill x={500} y={500} text="✓ secret in env vars, never in git" color={C.green} show={p > 0.8} />
          </g>
        )}

        {/* packets */}
        {s === 0 && (
          <>
            <Packet pts={API_REQ} p={p} from={0.1} to={0.45} color={C.pink} label="GET /profile" />
            <Packet pts={API_RES} p={p} from={0.55} to={0.9} color={C.red} label="who are you?" />
          </>
        )}
        {s === 1 && (
          <>
            <Packet pts={LOGIN_REQ} p={p} from={0.05} to={0.38} color={C.pink} label="email + password" />
            <Packet pts={TO_DB} p={p} from={0.5} to={0.78} color={C.amber} label="hash ✓" />
          </>
        )}
        {s === 3 && <Packet pts={LOGIN_RES} p={p} from={0.1} to={0.6} color={C.green} label="🎫 token" />}
        {s === 4 && <Packet pts={API_REQ} p={p} from={0.15} to={0.65} color={C.pink} label="Bearer 🎫" />}
        {s === 5 && (
          <>
            <Packet pts={API_REQ} p={p} from={0.02} to={0.2} color={C.pink} label="Bearer 🎫" />
            <Packet pts={API_RES} p={p} from={0.72} to={0.95} color={C.green} label="200 profile" />
          </>
        )}
        {s === 6 && (
          <>
            <Packet pts={API_REQ} p={p} from={0.4} to={0.58} color={C.amber} label="Bearer (edited)" />
            <Packet pts={API_RES} p={p} from={0.78} to={0.97} color={C.red} label="401" />
          </>
        )}
        {s === 7 && (
          <>
            <Packet pts={API_REQ} p={p} from={0.3} to={0.5} color={C.pink} label="old token" />
            <Packet pts={LOGIN_RES} p={p} from={0.72} to={0.95} color={C.green} label="new 🎫" />
          </>
        )}

        {/* callouts */}
        <Pill x={470} y={190} text="bcrypt.compare(password, hash) ✓" color={C.green} show={s === 1 && p > 0.6} />
        <Pill x={470} y={190} text="🔑 signed with a secret only the server has" color={C.green} show={s === 2 && p > 0.82} />
        <Pill x={470} y={440} text="Authorization: Bearer eyJhbGciOi…" color={C.pink} show={s === 4 && p > 0.5} />
        <Pill x={780} y={430} text="1 · recompute signature ✓" color={C.cyan} show={s === 5 && p > 0.22} />
        <Pill x={780} y={470} text="2 · exp not passed ✓" color={C.cyan} show={s === 5 && p > 0.4} />
        <Pill x={780} y={510} text="3 · req.user = { id: 7 }" color={C.green} show={s === 5 && p > 0.58} />
        <Pill x={470} y={440} text="no DB lookup = stateless" color={C.violet} show={s === 5 && p > 0.82} />
        <Pill x={780} y={470} text="signature ≠ recomputed ✖" color={C.red} show={s === 6 && p > 0.6} />
        <Pill x={470} y={190} text="client edits the payload" color={C.amber} show={s === 6 && p > 0.2 && p < 0.5} />
        <Pill x={470} y={190} text="refresh token (7 days) → new access token" color={C.green} show={s === 7 && p > 0.72} />
        <Note x={470} y={190} size={13} color="#9aa4b8" show={s === 0 && p > 0.6}>“Who are you?” on every single request</Note>
      </g>
    );
  },
};
