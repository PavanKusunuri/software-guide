import { fmt, lat, ms, pct, tier, tone } from '../../casekit/sim.js';

const src = {
  q3: { label: 'Spotify: third quarter 2026 results', url: 'https://newsroom.spotify.com/2026-10-22/spotify-q3-2026-earnings/' },
  events: { label: 'Spotify Engineering: event delivery, life in the cloud (2019)', url: 'https://engineering.atspotify.com/2019/11/spotifys-event-delivery-life-in-the-cloud' },
  p2p: { label: 'Kreitz & Niemelä: Spotify, large scale, low latency, P2P music-on-demand (2010)', url: 'https://typeset.io/pdf/spotify-large-scale-low-latency-p2p-music-on-demand-4iqt1rc6us.pdf' },
  noP2p: { label: 'TorrentFreak: Spotify shuts down its P2P network (2014)', url: 'https://torrentfreak.com/spotify-starts-shutting-down-its-massive-p2p-network-140416/' },
  cloud: { label: 'Google Cloud: Spotify chooses Google Cloud Platform (2016)', url: 'https://cloud.google.com/blog/products/gcp/spotify-chooses-google-cloud-platform-to-power-data-infrastructure' },
  cdn: { label: 'Spotify Engineering: how Spotify aligned CDN services (2020)', url: 'https://engineering.atspotify.com/2020/2/how-spotify-aligned-cdn-services-for-a-lightning-fast-streaming-experience' },
  apr25: { label: 'Spotify incident report: 16 April 2025', url: 'https://engineering.atspotify.com/2025/5/incident-report-spotify-outage-on-april-16-2025' },
  jan23: { label: 'Spotify incident report: 14 January 2023', url: 'https://engineering.atspotify.com/2023/2/incident-report-spotify-outage-on-january-14-2023' },
  mar22: { label: 'Spotify incident report: 8 March 2022', url: 'https://engineering.atspotify.com/2022/3/incident-report-spotify-outage-on-march-8' },
};

const parts = {
  users: {
    icon: '🎧', title: 'Listeners', real: '788 million a month in Q3 2026', level: 'documented', src: ['q3'],
    what: 'Phones, speakers, cars and TVs. Each one plays small audio files, one after another, and reports what was played.', why: 'Audio is light. The hard part is starting each song at once, and counting every play correctly.',
    scale: 'The device does real work here: it keeps songs in a local cache and can fetch the next one early.', tradeoff: 'Fetching ahead makes skips feel instant, but wastes data when the listener changes their mind.',
  },
  edge: {
    icon: '🛂', title: 'Perimeter proxies', real: 'Envoy, with Spotify’s own filters', level: 'documented', src: ['apr25'],
    what: 'The first software that receives your traffic. It checks and limits requests, then sends them to the right service in the right region.', why: 'One guarded entrance is easier to secure than hundreds of open services.',
    scale: 'Add proxies in every region.', tradeoff: 'Everything passes through it. In April 2025 one change crashed all of them at the same moment.',
  },
  cdn: {
    icon: '🌍', title: 'Audio CDN', real: 'several providers; Spotify has named Akamai, AWS and Fastly', level: 'documented', src: ['cdn'],
    what: 'Stores songs near listeners and hands them out in small pieces.', why: 'A short distance means the first second of music arrives quickly.', scale: 'Songs never change, so they can be cached for a very long time. Popular ones are nearly always there already.', tradeoff: 'The long tail of rarely played songs is often not cached, and must come from the main storage.',
  },
  storage: {
    icon: '💿', title: 'Audio storage', real: 'cloud object storage', level: 'general', src: [],
    what: 'The master copy of every track, in several qualities.', why: 'You need one safe, cheap place for the whole catalogue.', scale: 'Object storage grows almost without limit.', tradeoff: 'It is slower than the CDN, so it should only see the rare tracks.',
  },
  meta: {
    icon: '🗂️', title: 'Playlist and catalogue data', real: 'many small services and databases', level: 'documented', src: ['cloud'],
    what: 'Knows your playlists, the album pages and which file belongs to which song.', why: 'A press on Play has to be turned into the right file for your country and device.', scale: 'Reads are cached. Playlists are split by owner.', tradeoff: 'Shared playlists can be edited by several people at once, so edits must be merged.',
  },
  intake: {
    icon: '📥', title: 'Event intake', real: 'over 8 million events a second at the peak in early 2019', level: 'documented', src: ['events'],
    what: 'Receives “this song was played” and more than 500 other kinds of event, and publishes each kind to its own topic.', why: 'Plays decide what artists are paid. Losing them is not an option.', scale: 'Stateless servers in front of a managed message service.', tradeoff: 'It is easy to send events, so teams send too many. Spotify wrote that it collected more data than it could use.',
  },
  reports: {
    icon: '💰', title: 'Royalties and charts', real: 'some event types come with outside deadlines', level: 'documented', src: ['events'],
    what: 'The finished results: what each artist is owed, the charts, recommendations and Wrapped.', why: 'This is where a small play event turns into money.', scale: 'Reports run on closed hourly files, so they can be repeated at any time.', tradeoff: 'If anything before it is late, it is late too.',
  },
  etl: {
    icon: '🏭', title: 'Event processing', real: 'a separate pipeline for each event type', level: 'documented', src: ['events'],
    what: 'Sorts events into hourly buckets, removes duplicates, encrypts personal data and saves the result.', why: 'Royalties, charts, recommendations and Wrapped are all built from these files.', scale: 'Each event type has its own topic, workers and deadline.', tradeoff: 'Hundreds of small pipelines need automation to create, watch and delete them.',
  },
};

const sim = {
  title: 'Keep the music playing', lead: 'Two systems share one app: one plays songs, the other counts them.', first: 'intake', latencyLimit: 420, baseCost: 25, statusSub: 'Music and play counts together',
  status: { smooth: ['Playing, and counting', '🎵'], degraded: ['Something is late', '⏳'], down: ['Service failing', '⚠'] },
  load: { icon: '🎧', label: 'Listening right now', min: 1e5, max: 1e8, start: 1e6, chips: [1e6, 1e7, 4e7, 1e8] },
  parts: {
    edge: { icon: '🛂', label: 'Proxies', cap: 20e3, unit: 'req/s', cost: 1, min: 1, max: 400, start: 5, hot: 'The front-door proxies are full, so nothing gets in. Add more.' },
    meta: { icon: '🗂️', label: 'Playlists', cap: 10e3, unit: 'req/s', cost: 1.5, min: 1, max: 600, start: 7, levers: ['prefetch'], hot: 'Playlist and catalogue services are busy, so album pages load slowly.' },
    cdn: { icon: '🌍', label: 'Audio CDN', cap: 100, unit: 'Gbps', cost: 4, min: 1, max: 400, start: 3, levers: ['prefetch'], hot: 'The CDN cannot carry all the audio. Songs start late or stop.' },
    intake: { icon: '📥', label: 'Event intake', cap: 50e3, unit: 'events/s', cost: 0.8, min: 1, max: 600, start: 4, hot: 'Play events are being dropped at the door, and with them artists’ royalties. Add intake servers.' },
    etl: { icon: '🏭', label: 'Processing', cap: 25e3, unit: 'events/s', cost: 1, min: 1, max: 900, start: 7, levers: ['isolate'], hot: 'Event processing is behind, so reports will be late.' },
  },
  nodes: {
    users: { x: 82, y: 240, w: 136, h: 84, icon: '🎧', label: 'Listeners' }, cdn: { x: 440, y: 85, w: 190, h: 104 }, storage: { x: 860, y: 85, w: 176, h: 76, icon: '💿', label: 'All songs' },
    edge: { x: 330, y: 250, w: 176, h: 104 }, meta: { x: 620, y: 250, w: 180, h: 104 }, intake: { x: 440, y: 410, w: 186, h: 104 }, etl: { x: 680, y: 410, w: 180, h: 104 }, reports: { x: 905, y: 410, w: 150, h: 76, icon: '💰', label: 'Royalties' },
  },
  edges: [
    { from: 'users', to: 'cdn', color: '#1ed760', label: 'audio', dy: -14 }, { from: 'cdn', to: 'storage', color: '#f5c542', label: 'rare songs' }, { from: 'users', to: 'edge', color: '#4cc9f0' }, { from: 'edge', to: 'meta', color: '#b57bff' },
    { from: 'users', to: 'intake', color: '#ff9e3d', label: 'play events', dy: 34 }, { from: 'intake', to: 'etl', color: '#ff9e3d' }, { from: 'etl', to: 'reports', color: '#ff9e3d' },
  ],
  toggles: [
    { key: 'prefetch', label: 'Device cache and next-song fetch', hint: 'Fewer repeat downloads, instant next track' }, { key: 'isolate', label: 'One lane per event type', hint: 'A noisy event cannot block royalty events' },
  ],
  events: [
    { key: 'album', icon: '💿', label: 'A superstar drops an album', text: 'Midnight: everyone opens the same album page and presses Play.' },
    { key: 'noisy', icon: '📢', label: 'A buggy app floods events', text: 'A new release logs every screen touch. Event volume jumps by half.' },
  ],
  missions: [
    { id: 's1', title: 'Morning commute', load: 1e7, budget: 290, text: '10M listeners for under $290/hr.', win: 'The device cache did a lot of the CDN’s work.' },
    { id: 's2', title: 'Noisy neighbour', load: 2e7, event: 'noisy', budget: 640, text: '20M listeners. Pay artists on time through a flood, under $640/hr.', win: 'Separate lanes kept the important events moving.' },
    { id: 's3', title: 'Midnight release', load: 4e7, event: 'album', budget: 1700, text: '40M listeners. Stay smooth through an album drop, under $1,700/hr.', win: 'You sized for the spike and not the average.' },
  ],
  flow(c, ev) {
    const album = ev === 'album';
    const start = c.load / 200; // a song every 200 seconds
    const req = c.load * 0.03 * (album ? 2 : 1);
    const edge = tier(req, c.edge, 20e3);
    const meta = tier(edge.served * (c.prefetch ? 0.8 : 1), c.meta, 10e3);
    const gbps = c.load * 160e-6 * (c.prefetch ? 0.65 : 1) * (album ? 1.4 : 1);
    const cdn = tier(gbps, c.cdn, 100);
    const good = c.load * 0.1 * (album ? 1.3 : 1);
    const noise = ev === 'noisy' ? good * 0.5 : 0;
    const intake = tier(good + noise, c.intake, 50e3);
    const cap = c.etl * 25e3;
    const arrive = intake.served;
    const etlRaw = tier(arrive, c.etl, 25e3);
    // With lanes, important events get their capacity first and only the noise waits.
    const goodIn = good * intake.pass;
    const goodOk = c.isolate ? Math.min(1, cap / Math.max(goodIn, 1)) : etlRaw.pass;
    const etl = c.isolate ? { ...etlRaw, load: goodIn, u: goodIn / cap, pass: goodOk } : etlRaw;
    const music = Math.min(cdn.pass, 0.3 + 0.7 * edge.pass * meta.pass);
    const counted = intake.pass * goodOk;
    const latency = lat(c.prefetch ? 12 : 60, cdn.u) + lat(15, edge.u) + lat(20, meta.u);
    const late = counted < 0.99;
    return {
      tiers: { edge, meta, cdn, intake, etl }, ok: Math.min(music, intake.pass), latency, degraded: late,
      note: late ? 'The music still plays, so listeners notice nothing. But play counts, and the payments built on them, are late.' : undefined,
      edges: { 'users-cdn': [gbps * 10, 1 - cdn.pass], 'cdn-storage': [gbps], 'users-edge': [req, 1 - edge.pass], 'edge-meta': [meta.load, 1 - meta.pass], 'users-intake': [good + noise, 1 - intake.pass], 'intake-etl': [arrive, 1 - goodOk], 'etl-reports': [arrive * goodOk] },
      detail: { users: `${fmt(c.load)} playing`, storage: 'every track, safe', reports: late ? 'late' : 'on time' },
      stats: [
        { label: 'Songs playing', value: pct(music), color: tone(1 - music, 0.01, 0.1) }, { label: 'Plays counted on time', value: pct(counted), color: tone(1 - counted, 0.01, 0.1) }, { label: 'Time to first sound', value: ms(latency), color: tone(latency, 250, 420) },
        { label: 'Song starts', value: `${fmt(start)}/s` }, { label: 'Events', value: `${fmt(good + noise)}/s` },
      ],
    };
  },
};

export default {
  id: 'spotify', name: 'Spotify', accent: '#1ed760', lab: '🛣️ Lanes lab', src, parts, sim,
  problem: {
    eyebrow: '🎵 Music streaming at scale', title: 'Press play, hear music. Then count it.', lead: 'A song is hundreds of times smaller than a film, so bandwidth is not the main worry. Spotify’s harder problems are starting instantly and counting every play, because plays decide who gets paid.',
    needs: ['Start a song so quickly that it feels like it was already on the phone.', 'Serve a huge catalogue where most songs are rarely played.', 'Record every play reliably, as royalties depend on it.', 'Let hundreds of teams send new kinds of data without breaking each other.'],
    hard: ['A listener starts a new song every few minutes, and skipping makes it far more often.', 'The famous songs are easy to cache. The other millions are not.', 'There are far more play events than song requests, and they arrive all day.', 'One noisy event can delay the ones that carry money.'],
  },
  numbers: [
    { value: '788M', label: 'monthly users in Q3 2026', level: 'documented', src: ['q3'] }, { value: '306M', label: 'paying subscribers in Q3 2026', level: 'documented', src: ['q3'] },
    { value: '8M/s', label: 'events at the peak, early 2019', level: 'documented', src: ['events'] }, { value: '350 TB', label: 'of raw event data a day in 2019', level: 'documented', src: ['events'] },
    { value: '500+', label: 'kinds of event, each with its own pipeline', level: 'documented', src: ['events'] }, { value: '~2,500', label: 'virtual machines moving events in 2019', level: 'documented', src: ['events'] },
    { value: '265 ms', label: 'median time to start a song in 2010', level: 'documented', src: ['p2p'] }, { value: '8.8%', label: 'of music came from Spotify’s own servers in 2010; the rest came from other listeners and local caches', level: 'documented', src: ['p2p'] },
  ],
  evolution: {
    title: 'From borrowed bandwidth to the cloud', lead: 'Spotify changed its foundations twice, and each time by giving up something it had built itself.',
    steps: [
      { when: '2010', title: 'Listeners share songs with each other', text: 'The desktop app fetched the first piece of a song from Spotify’s servers and the rest from other listeners. Only 8.8% of music data came from the servers, and half of all songs started within 265 ms.', lesson: 'When bandwidth is expensive, let the clients help.', level: 'documented', src: ['p2p'] },
      { when: '2014', title: 'Peer-to-peer is switched off', text: 'Spotify phased out the desktop P2P network. Phones had never used it, and there were now enough servers around the world.', lesson: 'Delete clever code when the reason for it is gone.', level: 'reported', src: ['noP2p'] },
      { when: '2016', title: 'Out of the data centre business', text: 'With over 75 million users, Spotify announced a move to Google Cloud. Its services and its data systems moved as two separate streams of work.', lesson: 'Run yourself only what makes you special.', level: 'documented', src: ['cloud'] },
      { when: '2017', title: 'Kafka makes way for a managed queue', text: 'The old event system was retired in February 2017. In the new one, every event type had its own topic, processing and storage. The old and new systems ran side by side until the results matched.', lesson: 'Run both, compare, then switch.', level: 'documented', src: ['events'] },
      { when: '2020', title: 'One way to use a CDN', text: 'Audio delivery already worked well, but teams had set up images and other files in many different ways. A small team built one simple path for everyone.', lesson: 'Growth creates copies of the same solution. Someone has to tidy up.', level: 'documented', src: ['cdn'] },
    ],
  },
  choices: [
    { q: 'How do you deal with 500 kinds of event?', picked: 'Separate them at the entrance: one topic, one pipeline and one deadline for each.', instead: 'One shared stream for everything.', why: 'A broken or noisy event type cannot hold up royalties.', cost: 'Hundreds of pipelines. They need automation to create, watch and remove them.', level: 'documented', src: ['events'] },
    { q: 'What if some data arrives late?', picked: 'Keep going. Deliver the event types that are ready.', instead: 'Waiting until every hour is complete.', why: 'Spotify calls it “liveness over lateness”. One late type should not stop the rest.', cost: 'People who use the data must handle late hours.', level: 'documented', src: ['events'] },
    { q: 'Build or rent the message queue?', picked: 'Rent: Google Cloud Pub/Sub.', instead: 'Running Kafka themselves.', why: 'Moving messages is not what makes Spotify different.', cost: 'Early versions did not fit, so they first had to write their own client libraries.', level: 'documented', src: ['events'] },
    { q: 'Where does the next song come from?', picked: 'Fetched to the device before the current one ends.', instead: 'Downloading only when the song starts.', why: 'Most of the time you know what is next, so the wait can be hidden.', cost: 'A skipped song was downloaded for nothing.', level: 'general', src: [] },
  ],
  data: {
    title: 'Songs are easy, plays are precious', lead: 'The files are big but never change. The events are tiny, but there are a huge number and they turn into money.',
    rows: [
      { what: 'Audio file', store: 'CDN, then object storage', key: 'file_id', stale: 'Impossible: files never change', level: 'general' }, { what: 'Playlist', store: 'Playlist service', key: 'playlist_id', stale: 'A moment is fine', level: 'general' },
      { what: 'Play event', store: 'Topic, then hourly files', key: 'event type, hour', stale: 'Must arrive before its deadline', level: 'documented' }, { what: 'Royalty report', store: 'Data warehouse', key: 'track_id, day', stale: 'Late is bad, wrong is worse', level: 'documented' },
    ],
    codeTitle: 'What a play event might look like', codeLevel: 'model', code: '{\n  "event":     "TrackPlayed",\n  "event_id":  "9f1c-…",   // to drop duplicates\n  "track_id":  "track:123",\n  "ms_played": 184000,\n  "user_id":   "🔒 encrypted",\n  "time":      "2026-12-29T08:14:03Z"\n}',
    notes: ['Phones go offline in the middle of a song and send the event later, sometimes twice. The event_id lets the pipeline keep one copy.', 'Spotify marks which fields are personal, and the pipeline encrypts them.', 'Events are stored in hourly buckets that never change once closed, so any report can be run again.'], src: ['events'],
  },
  failures: {
    title: 'Three real outages', lead: 'Spotify publishes its incident reports. None of these three was caused by too many listeners.',
    items: [
      { when: '16 April 2025', title: 'A low-risk change, everywhere at once', level: 'documented', src: ['apr25'], chain: ['The order of filters in the front-door proxies was changed in all regions at the same time.', 'It triggered a bug, and every proxy crashed at once.', 'All apps retried together, creating a huge spike.', 'Restarted proxies used more memory than allowed and were killed again.', 'Extra capacity broke the loop. The outage lasted from 12:20 to 15:45 UTC.'], lesson: '“Low risk” is a reason to go slowly in one region first, not a reason to skip that step.' },
      { when: '14 January 2023', title: 'DNS depended on a Git server', level: 'documented', src: ['jan23'], chain: ['Internal DNS servers loaded settings from the Git server.', 'Git went down for planned maintenance, which was expected and safe.', 'When it came back, invalid settings were applied.', 'Within an hour every internal DNS server was down.', 'The tools needed to fix it were unreachable too.'], lesson: 'Test coming back as well as going down, and keep a way in that does not depend on the broken system.' },
      { when: '8 March 2022', title: 'Logged out, and locked out', level: 'documented', src: ['mar22'], chain: ['A cloud service that helps services find each other had an outage.', 'A bug in a client library turned that into failures at Spotify.', 'People who were logged out could not log back in.', 'Engineers switched back to DNS-based discovery.'], lesson: 'Keep the old, boring way working as a fallback.' },
    ],
  },
  estimate: {
    lead: 'Compare the music with the messages about the music.',
    inputs: [
      { key: 'l', label: 'Listening at the same time', min: 1e6, max: 2e8, step: 1e6, start: 5e7, show: fmt }, { key: 'b', label: 'Audio quality', min: 96, max: 1000, step: 8, start: 160, show: (x) => `${x} kbps` },
      { key: 's', label: 'A new song every', min: 20, max: 300, step: 10, start: 180, show: (x) => `${x} s` }, { key: 'e', label: 'Events sent per song', min: 1, max: 60, step: 1, start: 20, show: fmt },
    ],
    rows: (v) => [
      { label: 'Audio traffic', how: 'listeners × quality', value: `${fmt((v.l * v.b) / 1e9)} Tbps` }, { label: 'Song starts', how: 'listeners ÷ song length', value: `${fmt(v.l / v.s)}/s` },
      { label: 'Events', how: 'song starts × events per song', value: `${fmt((v.l / v.s) * v.e)}/s` }, { label: 'Same crowd watching 5 Mbps video', how: 'for comparison', value: `${fmt((v.l * 5) / 1e6)} Tbps` },
    ],
    takeaway: 'Music needs a small fraction of the bandwidth of video. The number of events is what grows without anyone noticing.',
  },
  traces: [
    { label: '▶ Press play', steps: [
      { title: 'Is it already here?', node: 'users', level: 'general', text: 'The app looks in its own cache. If the song was fetched early, the music starts with no network at all.' }, { title: 'Through the front door', node: 'edge', level: 'documented', text: 'A proxy checks the request and sends it to the right service.' },
      { title: 'Which file?', node: 'meta', level: 'general', text: 'The track is matched to a file for your country, device and quality setting.' }, { title: 'First piece from nearby', node: 'cdn', level: 'documented', text: 'The CDN sends the first piece. Playback starts while the rest downloads.' }, { title: 'A rare song', node: 'storage', level: 'general', text: 'If the CDN does not have it, it fetches it once from main storage and keeps a copy.' },
    ] },
    { label: '💰 Count the play', steps: [
      { title: 'The song was heard', node: 'users', level: 'general', text: 'The app writes a play event and keeps it until the server confirms it.' }, { title: 'Sort at the door', node: 'intake', level: 'documented', text: 'The event service recognises the type, rejects broken events and publishes the rest to that type’s own topic.' },
      { title: 'Clean and store', node: 'etl', level: 'documented', text: 'Its own pipeline removes duplicates, encrypts personal fields and writes an hourly file.' }, { title: 'Turn it into money', node: 'reports', level: 'documented', text: 'Some event types are used to pay labels and artists, so they come with strict deadlines.' },
    ] },
  ],
  glossary: [
    ['🛣️', 'Topic', 'A named stream of messages. Consumers read only the topics they care about.'], ['⏰', 'SLO', 'A target you promise yourself, such as “delivered within 24 hours”.'], ['🏭', 'ETL', 'Extract, transform, load: read raw data, clean it, store it somewhere useful.'],
    ['📚', 'Long tail', 'The great many items that are each wanted only now and then.'], ['⏭️', 'Prefetch', 'Downloading something before it is asked for.'], ['🕸️', 'Peer-to-peer', 'Clients send data to each other instead of getting everything from a server.'],
  ],
  quiz: [
    { q: 'A bug in one app version sends ten times too many “button tapped” events. How do royalties stay on time?', options: ['A bigger database', 'Each event type has its own lane and capacity', 'Deleting old events', 'Asking users to update'], answer: 1, why: 'Isolation limits the damage to the noisy type. That is the core of Spotify’s design.' },
    { q: 'Why can a song be cached for years, but a playlist cannot?', options: ['Songs are smaller', 'Playlists are private', 'A song file never changes, a playlist does', 'CDNs only support audio'], answer: 2, why: 'Data that never changes is the easiest kind to cache. A new version simply gets a new name.' },
    { q: 'A phone sends the same play event twice after a tunnel. What should happen?', options: ['Pay twice', 'Drop both', 'Keep one, matched by event_id', 'Ask the user'], answer: 2, why: 'Senders retry, so duplicates are normal. A unique ID lets the pipeline remove them.' },
    { q: 'What turned the April 2025 crash into a three-hour outage?', options: ['Too few songs in the cache', 'Retries plus a memory limit kept killing the restarted proxies', 'A stolen password', 'A full disk'], answer: 1, why: 'The bug started it. The retry spike and the memory setting kept it going.' },
  ],
  notPublic: ['Event volume since 2019. It is surely higher now.', 'How much audio traffic each CDN carries.', 'How plays are checked for fraud.'],
  assumptions: ['All capacities and prices per server.', '160 kbps per listener, a new song every 200 seconds, one event every 10 seconds.', 'Device cache and prefetch save 35% of audio traffic.'],
};
