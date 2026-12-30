export const API_STYLES = [
  {
    id: 'api-styles', n: 111, cat: 'architecture', icon: '🔀', title: 'API communication styles',
    tagline: 'REST, GraphQL, gRPC, webhooks, SSE, WebSockets and WebRTC: when to use which.',
    problem: "A food delivery app has to show menus, take orders, hear back from the payment provider, move the rider on a map and let the customer call the rider. Forcing all of that through one style of API gives you wasted requests, slow screens or a server relaying every second of audio.",
    idea: [
      "Start with **who speaks first** and **how often**. In **request-response** styles the client asks and the server answers. **REST** exposes resources as URLs and uses HTTP verbs, so it is simple and cacheable. **GraphQL** exposes a typed schema, usually on one endpoint, and the client names exactly the fields it wants. **gRPC** calls a remote function using compact **Protocol Buffers** over HTTP/2, which suits service-to-service traffic.",
      "When the **server** has news, you have other options. A **webhook** is an HTTP request that one server sends to another when something happens. **Server-Sent Events (SSE)** keep one HTTP response open and stream text events to the client, one way. A **WebSocket** is one long-lived connection where both sides send at any time. **Short polling** and **long polling** fake push with ordinary requests (lesson 35).",
      "**WebRTC** is a different kind of tool: it sends audio, video and data **directly between peers** when the network allows it, usually over UDP. It still needs servers. The peers swap connection details through a **signalling** channel you build (often a WebSocket), use **STUN** to discover their public address, and fall back to a **TURN** relay when a direct path is blocked. Large group calls normally go through a media server (an **SFU**).",
      "Real systems **mix** them. Also seen: **SOAP** (XML contracts, common in older enterprise systems), **JSON-RPC** (function calls as JSON), **tRPC** (typed calls between TypeScript client and server) and **WebTransport** (streams and datagrams over HTTP/3).",
    ],
    steps: [
      { t: 'Who starts?', d: 'Client asks (REST, GraphQL, gRPC) or server pushes (webhook, SSE, WebSocket).' },
      { t: 'Who is listening?', d: 'A browser, a mobile app, another service, or another user’s device.' },
      { t: 'How often, which way?', d: 'Occasional, a one-way stream, or constant traffic in both directions.' },
      { t: 'Pick the simplest', d: 'Begin with REST. Add another style only for the part that needs it.' },
    ],
    tryIt: ['Play **REST**, then **GraphQL**: count the round trips for one screen.', 'Play **Webhook**: the server, not the app, receives the call.', 'Play **WebRTC**: see how much happens before media flows directly.', 'Switch the job under “Which would you pick?” and guess before reading.'],
    terms: [{ t: 'Protocol Buffers', d: 'A compact binary format with a declared schema.' }, { t: 'Signalling', d: 'Swapping the details two peers need to connect.' }, { t: 'STUN / TURN', d: 'STUN finds your public address; TURN relays traffic.' }],
    use: ['**REST** for public APIs and everyday create, read, update, delete.', '**GraphQL** when many screens need different shapes of the same data.', '**gRPC** between your own services.', '**Webhooks** to tell another company’s server something happened.', '**SSE** for one-way feeds, **WebSockets** for chat and games, **WebRTC** for calls and screen sharing.'],
    watch: ['**Webhooks** can repeat or arrive out of order: verify the signature and be idempotent (lesson 25).', '**GraphQL** queries can get very expensive: limit depth and cost, and batch database lookups.', '**gRPC** cannot be called directly from a browser: use gRPC-Web with a proxy.', '**WebSockets** make servers stateful: plan reconnects and fan-out.', '**WebRTC** TURN relays cost bandwidth, and group calls need media servers.'],
    code: { title: 'The same ideas in a few lines each', lang: 'js', src: `// REST: one request per resource
const order = await (await fetch('/api/orders/42')).json();

// GraphQL: one request, you name the fields
await fetch('/graphql', { method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ query: '{ order(id: 42) { status rider { name } } }' }) });

// gRPC (.proto): a typed function that can stream
// rpc TrackRider(OrderId) returns (stream Location);

// Webhook (Express): the payment company calls you
app.post('/webhooks/payments', express.raw({ type: '*/*' }), async (req, res) => {
  if (!validSignature(req)) return res.sendStatus(401);
  await queue.add(req.body); res.sendStatus(200);    // save, answer, work later
});

// SSE: server -> browser
new EventSource('/orders/42/events').onmessage = (e) => show(JSON.parse(e.data));

// WebSocket: both directions
const ws = new WebSocket('wss://example.com/chat');
ws.onopen = () => ws.send('On my way');

// WebRTC: peer to peer (signal.send is your own channel)
const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.example.com' }] });
pc.onicecandidate = (e) => e.candidate && signal.send({ candidate: e.candidate });
const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
mic.getTracks().forEach((t) => pc.addTrack(t, mic));
await pc.setLocalDescription(await pc.createOffer());
signal.send({ sdp: pc.localDescription });` },
    real: 'GitHub offers both a REST and a GraphQL API plus webhooks; payment gateways such as Stripe report results by webhook; Google Meet uses WebRTC in the browser.',
    quiz: { q: 'You are adding one-to-one video calls to your app. Which fits best?', options: ['WebRTC, with your own signalling and a TURN fallback', 'WebSockets, sending video frames through your server', 'Server-Sent Events for the video and POST for the replies'], answer: 0, why: 'WebRTC is built for live media between peers. You supply signalling, and TURN covers networks that block a direct path.', notes: ['', 'TCP stalls when packets are lost, and your server carries all the video.', 'SSE sends text in one direction. It is not made for live media.'] },
  },
];
