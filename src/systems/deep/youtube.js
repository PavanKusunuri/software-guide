export default {
  reqs: {
    fn: [
      '**Upload** videos of any size, from any device, and resume if the connection drops.',
      '**Process** each upload into formats every device can play.',
      '**Play** a video quickly, with seeking and automatic quality changes.',
      '**Find and describe** videos: titles, thumbnails, search, view counts, comments.',
    ],
    nfn: [
      '**Playback starts fast** (low start-up delay) and rarely stalls.',
      '**Uploads are never lost**: durable storage before anything else.',
      '**Reads vastly outnumber writes**: design for watching first.',
      '**Cost matters**: video is the heaviest data on the internet, so bandwidth and storage drive the bill.',
    ],
    est: {
      title: 'Why a CDN is not optional (worked example)',
      note: 'Assumptions are invented for practice. They are not YouTube figures. Change them and redo the arithmetic.',
      rows: [
        ['Uploads per day', '100,000', 'Assumption.'],
        ['Average length / raw size', '5 min × 50 MB/min = 250 MB', 'Assumption. Raw uploads vary a lot.'],
        ['Raw ingest per day', '100,000 × 250 MB = 25 TB', 'Storage you must write durably every day, before renditions.'],
        ['Encode jobs per day', '100,000 videos × 5 renditions = 500,000', 'About 5.8 jobs per second on average, but spiky and CPU-heavy.'],
        ['Views per day', '100 million', 'Assumption. Reads are ~1000× uploads.'],
        ['Data per view', '4 Mbps × 300 s = 1,200 Mb = 150 MB', 'A 5-minute watch at 4 Mbps.'],
        ['Egress per day', '100M × 150 MB = 15 PB', 'Petabytes every day.'],
        ['Average egress rate', '15 PB ÷ 86,400 s ≈ 174 GB/s ≈ 1.4 Tbps', 'No single data centre can serve this. Edge caches close to viewers must.'],
      ],
    },
  },

  components: [
    { icon: '📱', n: 'Client and player', what: 'The app or browser, including the **video player** that downloads small pieces of video, buffers them and decodes them.', why: 'The player, not the server, decides which quality to fetch next. This is what makes playback adapt to a bad network.', build: 'Use an existing player library (for example a DASH/HLS-capable one) rather than writing your own. It needs a buffer, a bandwidth estimator and logic to switch quality.', scale: 'A slow phone on a weak network is the normal case. Pick a **conservative start quality**, then raise it. Log stalls and start-up time from real clients; they are your key metrics.' },
    { icon: '🚪', n: 'API gateway and load balancer', what: 'The front door: it **authenticates** requests, applies **rate limits** and spreads traffic over many identical servers.', why: 'Without it each service must reimplement auth and throttling, and one noisy client could overload everything.', build: 'Put a managed load balancer in front of stateless API servers. Keep servers stateless (no per-user memory) so you can add or remove them freely.', scale: 'Scale horizontally behind the balancer. Health checks remove broken servers automatically. Rate limit uploads harder than reads.' },
    { icon: '⬆️', n: 'Upload service', what: 'Receives the raw video, in **chunks**, and stores it. It must survive dropped connections.', why: 'A phone uploading 2 GB over mobile data will lose connection. Restarting from zero would make uploads impossible.', build: 'Use **resumable, chunked uploads**: the client asks for an upload session, sends numbered chunks, and can ask “which chunks do you have?” to continue. Better still, give the client a **pre-signed URL** so bytes go straight to object storage and bypass your API servers.', scale: 'Upload traffic is large but small in request count. Keep it off the playback path. Validate size and type early to reject junk cheaply.' },
    { icon: '🗄️', n: 'Raw object store', what: 'Durable storage for the original files, organised as **objects** (a file plus a key), not as a file system tree.', why: 'You must never lose the original. If you improve your encoders later you can **re-encode from the source**.', build: 'Use an object store with replication across failure zones. Store originals under a key like `raw/{videoId}/source`. Apply lifecycle rules (move old originals to cheaper storage).', scale: 'Practically unlimited horizontally. The risks are cost and accidental deletion, so use versioning and restricted delete permissions.' },
    { icon: '📬', n: 'Job queue', what: 'A buffer between “upload finished” and “encode it”. Each message says “process video X”.', why: 'Encoding is slow and bursty. A queue **absorbs spikes** and lets workers consume at their own speed. The upload API can reply immediately.', build: 'Publish a message after the raw object is safely stored. Workers pull jobs, and **acknowledge only when done**, so a crashed worker’s job is retried. Add a dead-letter queue for jobs that keep failing.', scale: 'Watch **queue depth and age**: if the oldest job keeps growing, add workers. Jobs must be idempotent because they can be delivered twice.' },
    { icon: '⚙️', n: 'Transcoding workers', what: 'Machines that convert the original into several **renditions** (resolution and bitrate pairs) in compatible codecs.', why: 'The original may be a huge, odd format. Viewers need many sizes: a 4K phone and a 360p connection cannot share one file.', build: 'Split the video into short **segments**, encode them in parallel, then join. Define a **bitrate ladder** (for example 1080p, 720p, 480p, 360p). Make each step a stateless task so any worker can take it.', scale: 'This is the most CPU-hungry part. Use autoscaling and cheap, interruptible machines, since jobs can be retried. Specialised hardware can pay off at very large scale.' },
    { icon: '🧩', n: 'Packager and manifest', what: 'Cuts each rendition into small **segments** (a few seconds each) and writes a **manifest**: a text file listing every rendition and segment.', why: 'The player needs a map. Small segments let it switch quality at any boundary and start playing after downloading only the first piece.', build: 'Output segments as separate files plus a manifest in an adaptive-streaming format (DASH or HLS). See the sample manifest below.', scale: 'Segments are **immutable and cacheable forever**, which is exactly what CDNs love. Only the manifest changes (for live streams).' },
    { icon: '🌍', n: 'CDN: edge, regional and origin', what: 'A global network of caches. The **edge** is near viewers; the **origin** is your own storage that holds everything.', why: 'It cuts latency and carries almost all the bandwidth. Serving every viewer from one place is physically and financially impossible.', build: 'Point the player at CDN URLs. On a **cache miss** the edge asks a regional cache, which asks the origin, then stores the segment. Set long cache lifetimes on segments. An **origin shield** (one cache layer in front of the origin) stops thousands of edges hitting it at once.', scale: 'Track **cache hit ratio**. Popular videos are served from the edge; the **long tail** of rarely watched videos misses often, so keep a deeper tier for them. Pre-warm caches for a launch you know is coming.' },
    { icon: '🗃️', n: 'Metadata service and database', what: 'Stores facts about each video: title, owner, status, renditions, privacy, counts.', why: 'It is the system of record that the whole product reads on every page load.', build: 'A relational database is a fine start: a `videos` table keyed by ID, plus `users` and `comments`. When one database is too small, **shard** by video or user ID. YouTube built Vitess to scale MySQL this way.', scale: 'Cache hot rows in memory. Use read replicas for reads. Choose a shard key that spreads load: sharding by creator makes one viral channel a hot spot.' },
    { icon: '🔢', n: 'Counters and analytics pipeline', what: 'Counts views, likes and watch time, then feeds recommendations and billing.', why: 'Incrementing one database row for every view would melt it: a viral video receives thousands of views a second.', build: 'Emit a **view event** to a stream, **aggregate in batches** (per video per minute), and write the totals. Display slightly stale counts. Filter bots and repeated views before counting.', scale: 'Accept approximate and delayed numbers. Exact real-time counts are expensive and rarely needed. Keep raw events for fraud checks.' },
    { icon: '🔎', n: 'Search index', what: 'A separate search engine over titles, descriptions and captions.', why: 'A relational database is poor at relevance-ranked text search.', build: 'Update the index asynchronously when a video is published or edited, from the same event stream. Return video IDs, then read details from the metadata service.', scale: 'Index freshness is a trade-off: seconds of delay is fine. Shard the index by document ID.' },
    { icon: '🖼️', n: 'Thumbnails and previews', what: 'Small images extracted from the video, so lists and search results load fast.', why: 'The grid of videos is the first thing users see; it must not download video to show a picture.', build: 'The transcoding job also extracts a few frame candidates. Store them in object storage and serve through the CDN.', scale: 'Images are tiny but extremely numerous. Cache aggressively and generate several sizes.' },
  ],

  concepts: [
    { t: 'Adaptive bitrate streaming (ABR)', body: 'Instead of one big file, the video exists at several qualities, each cut into short segments. The player measures its download speed and picks the **best quality it can sustain for the next segment**. When the network worsens it drops a rung; when it improves it climbs. That is why a video blurs for a moment instead of freezing.' },
    { t: 'Bitrate ladder', body: 'The list of quality levels you encode, for example 1080p at a high bitrate down to 360p at a low one. More rungs help more devices but cost **encode time and storage**. A common refinement is to choose rungs per video, because a cartoon needs fewer bits than a football match.' },
    { t: 'Codecs and containers', body: 'A **codec** (H.264, VP9, AV1) compresses the video; a **container** (MP4, fragmented MP4) packages the compressed streams. Newer codecs save bandwidth but cost more CPU to encode and need device support, so services keep older formats as fallbacks. Reports say YouTube uses VP9 and AV1 as well as older formats; the exact mix is not published.' },
    { t: 'Manifest and segments', body: 'The **manifest** is the table of contents: it lists renditions and where each segment lives. The player downloads it first, then the segments. Seeking to minute 40 just means fetching the right segment, not the whole file.' },
    { t: 'CDN caching, hit ratio and long tail', body: 'A **cache hit** is served from the edge; a **miss** goes upstream. The **hit ratio** (hits ÷ requests) is the headline CDN metric. A few videos are watched constantly (cached well); millions are watched rarely (the long tail), and these cause most misses. Tiered caches and origin shielding keep that from overloading the origin.' },
    { t: 'Resumable, chunked upload', body: 'The file is sent in numbered chunks. The server remembers which have arrived. After a failure the client asks “what do you have?” and sends only the rest. Each chunk can carry a checksum so corruption is detected.' },
    { t: 'Asynchronous processing', body: 'The user does not wait for encoding. The upload reports “received” and the video moves through states: `UPLOADED → PROCESSING → READY`. This **decoupling** through a queue is what lets slow work scale independently from the web request.' },
    { t: 'Sharding the metadata database', body: 'Splitting rows over many database servers by a **shard key**. Queries that include the key go to one shard; queries across shards are costly. Vitess is a layer that makes many MySQL shards look like one database to the application.' },
  ],

  code: [
    {
      title: 'Core API (sketch)', lang: 'HTTP',
      src: `POST /v1/uploads                 -> { uploadId, chunkSize, urls: [..] }
PUT  {presigned-url}             (send chunk N; resumable)
GET  /v1/uploads/{id}            -> { receivedChunks: [0,1,2,5] }
POST /v1/uploads/{id}/complete   -> 202 Accepted  (queues processing)

GET  /v1/videos/{id}             -> { title, status, manifestUrl, thumbnails }
GET  /v1/videos/{id}/manifest    -> 302 to the CDN manifest URL`,
    },
    {
      title: 'Metadata tables (sketch)', lang: 'SQL',
      src: `CREATE TABLE videos (
  id           BIGINT PRIMARY KEY,         -- time-sortable ID
  owner_id     BIGINT NOT NULL,
  title        TEXT   NOT NULL,
  status       TEXT   NOT NULL,            -- UPLOADED | PROCESSING | READY | FAILED
  raw_key      TEXT   NOT NULL,            -- object-store key of the original
  duration_ms  INT,
  created_at   TIMESTAMP NOT NULL
);
CREATE TABLE renditions (
  video_id  BIGINT, label TEXT,            -- '1080p', '720p', ...
  bitrate   INT,    manifest_path TEXT,
  PRIMARY KEY (video_id, label)
);`,
    },
    {
      title: 'An HLS master playlist: the “menu” of qualities', lang: 'm3u8',
      src: `#EXTM3U
#EXT-X-STREAM-INF:BANDWIDTH=5000000,RESOLUTION=1920x1080
1080p/index.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=2800000,RESOLUTION=1280x720
720p/index.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=800000,RESOLUTION=640x360
360p/index.m3u8`,
    },
  ],

  build: [
    { h: 'One server, one file', t: 'Accept an upload, store the MP4 on disk or in an object store, and serve it with a plain HTTP `<video>` tag. Good enough to learn from, but it cannot scale.' },
    { h: 'Move storage to an object store and process asynchronously', t: 'Store originals in object storage. After upload, push a job to a **queue**; a worker transcodes to a few renditions and flips `status` to `READY`.' },
    { h: 'Add adaptive streaming', t: 'Cut renditions into segments, write the manifest, and use an ABR-capable player. Playback now adapts to the network.' },
    { h: 'Put a CDN in front', t: 'Serve segments through a CDN with long cache lifetimes and an origin shield. Measure hit ratio and start-up time.' },
    { h: 'Scale the metadata layer', t: 'Add caching and read replicas, then shard by video ID when a single database is the limit. Move counters to an event stream with batch aggregation.' },
    { h: 'Add search, thumbnails and recommendations', t: 'Index videos asynchronously, generate thumbnails during transcoding, and keep recommendations as a separate service reading the event stream.' },
    { h: 'Harden and observe', t: 'Add monitoring for upload success, queue age, encode time, **stall rate** and CDN hit ratio, plus alerts. Test what happens when a transcoding worker or a CDN region disappears.' },
  ],

  mistakes: [
    '**Streaming one big MP4 to everyone.** No adaptation, no cheap seeking, wasted bandwidth.',
    '**Encoding inside the upload request.** It times out and cannot scale. Always queue it.',
    '**Counting views with `UPDATE ... SET views = views + 1`.** One hot row becomes a bottleneck. Batch it.',
    '**Forgetting the originals.** Without the source you can never re-encode with a better codec.',
    '**Ignoring the long tail.** A great hit ratio on popular videos can hide poor performance on everything else.',
  ],
};
