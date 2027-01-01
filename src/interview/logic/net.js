/* Pure logic behind the networking demos */

/** Waterfall for one page request. Times in ms. */
export function journey({ rtt, server, dnsCached, open, cdn, tls12 }) {
  const r = cdn ? 10 : rtt;
  const steps = [
    { l: 'DNS lookup', ms: dnsCached || open ? 0 : 50, tone: 'vio' },
    { l: 'TCP handshake', ms: open ? 0 : r, tone: 'warn' },
    { l: tls12 ? 'TLS 1.2 handshake' : 'TLS 1.3 handshake', ms: open ? 0 : r * (tls12 ? 2 : 1), tone: 'warn' },
    { l: 'Request + reply', ms: r, tone: '' },
    { l: cdn ? 'CDN cache' : 'Server work', ms: cdn ? 2 : server, tone: 'ok' },
  ];
  let at = 0;
  const out = steps.map((s) => { const x = { ...s, at }; at += s.ms; return x; });
  return { steps: out, total: at, work: out[4].ms };
}

/** 8 packets, one every 20 ms. TCP resends after 3 later packets got through, otherwise after a timeout. */
export function packets(lost, rtt, n = 8, gap = 20) {
  const one = rtt / 2;
  const rows = Array.from({ length: n }, (_, i) => ({ n: i + 1, sent: i * gap, lost: lost.has(i + 1) }));
  const arrive = rows.map((p) => {
    if (!p.lost) return p.sent + one;
    const later = rows.filter((q) => q.n > p.n && !q.lost);
    const resend = later.length >= 3 ? later[2].sent + rtt : p.sent + rtt + 200;
    return resend + one;
  });
  let max = 0;
  return rows.map((p, i) => { max = Math.max(max, arrive[i]); return { ...p, arrive: arrive[i], tcp: max, udp: p.lost ? null : p.sent + one }; });
}

/** N small files. One round trip each; every handshake and every loss costs whole round trips. */
export function http(version, n, loss, rtt = 100) {
  const setup = version === 3 ? rtt : 2 * rtt;
  const hit = Math.min(2, n - 1);                         // the file whose packet is lost
  const files = Array.from({ length: n }, (_, i) => {
    const conn = version === 1 ? i % 6 : 0; const round = version === 1 ? Math.floor(i / 6) : 0;
    const late = loss && (version === 1 ? conn === hit % 6 : version === 2 ? true : i === hit);
    const start = setup + round * rtt + (late && i !== hit && version === 1 ? rtt : 0);
    return { start, end: start + rtt + (late && (version !== 1 || i === hit) ? rtt : 0), late };
  });
  return { setup, files, total: Math.max(...files.map((f) => f.end)), late: files.filter((f) => f.late).length, rounds: version === 1 ? Math.ceil(n / 6) : 1 };
}

/* ---------- API styles ---------- */
const USER = { id: 7, name: 'Asha Rao', email: 'asha@example.com', phone: '+91 90000 00000', bio: 'Engineer, runner and amateur baker. Writes about databases.', avatarUrl: 'https://cdn.example.com/u/7/avatar.png', coverUrl: 'https://cdn.example.com/u/7/cover.png', location: 'Pune', timezone: 'Asia/Kolkata', language: 'en', createdAt: '2021-03-04T10:00:00Z', lastSeenAt: '2026-01-10T18:30:00Z', followers: 1204, following: 310, verified: true, settings: { theme: 'dark', emailDigest: 'weekly', showPhone: false } };
const POSTS = ['How indexes work', 'Baking sourdough', 'My first 10K'].map((title, i) => ({ id: 90 + i, authorId: 7, title, body: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. '.repeat(6).trim(), tags: ['life', 'tech'], createdAt: '2026-01-0' + (i + 1) + 'T09:00:00Z', commentCount: [3, 5, 2][i] }));
const comments = (p) => Array.from({ length: p.commentCount }, (_, i) => ({ id: p.id * 100 + i, postId: p.id, authorId: 20 + i, text: 'Great post, thank you for sharing this!', createdAt: '2026-01-05T09:00:00Z' }));
const size = (o) => new TextEncoder().encode(JSON.stringify(o)).length;
const str = (s) => 2 + new TextEncoder().encode(s).length;       // tag + length + bytes (short strings)
export function apiCompare({ name, posts, counts }, rtt) {
  const rest = []; const p = posts || counts;
  if (name) rest.push({ url: 'GET /users/7', bytes: size(USER), wave: 1 });
  if (p) rest.push({ url: 'GET /users/7/posts?limit=3', bytes: size(POSTS.map(({ commentCount, ...x }) => x)), wave: 1 });
  if (counts) POSTS.forEach((x) => rest.push({ url: `GET /posts/${x.id}/comments`, bytes: size(comments(x)), wave: 2 }));
  const shape = { data: { user: { ...(name && { name: USER.name }), ...(p && { posts: POSTS.map((x) => ({ ...(posts && { title: x.title }), ...(counts && { commentCount: x.commentCount }) })) }) } } };
  const any = name || p;
  const grpc = (name ? str(USER.name) : 0) + (p ? POSTS.reduce((a, x) => a + 2 + (posts ? str(x.title) : 0) + (counts ? 2 : 0), 0) : 0);
  const waves = rest.length ? Math.max(...rest.map((x) => x.wave)) : 0;
  return {
    needed: any ? size(shape.data.user) : 0,
    rest: { calls: rest, bytes: rest.reduce((a, x) => a + x.bytes, 0), n: rest.length, trips: waves, ms: waves * (rtt + 20) },
    gql: { bytes: any ? size(shape) : 0, n: any ? 1 : 0, trips: any ? 1 : 0, ms: any ? rtt + 20 : 0, shape },
    grpc: { bytes: grpc, n: any ? 1 : 0, trips: any ? 1 : 0, ms: any ? rtt + 20 : 0 },
  };
}
