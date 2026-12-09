// Evidence levels used across the YouTube episode.
//  documented — published by YouTube or Google (or, for the 2008 routing incident, by RIPE NCC)
//  reported   — second-hand notes or press coverage, often old
//  general    — standard industry practice; not a claim about what YouTube runs
//  model      — a simplification or number invented for this teaching simulator
export const EVIDENCE = {
  documented: { label: 'Published', icon: '✅', hint: 'Published by YouTube, Google or another primary source' },
  reported: { label: 'Reported', icon: '📰', hint: 'Second-hand notes or press coverage, often old' },
  general: { label: 'Reference design', icon: '📘', hint: 'Standard industry practice. Not a claim about what YouTube runs' },
  model: { label: 'Teaching model', icon: '🧪', hint: 'Simplified or invented for this simulator' },
};

export const SRC = {
  press: { label: 'YouTube for Press: YouTube by the numbers', url: 'https://blog.youtube/press/' },
  ceo2025: { label: 'YouTube blog (2025): the CEO’s big bets, with TV watch-time figures', url: 'https://blog.youtube/inside-youtube/our-big-bets-for-2025/' },
  vcuBlog: { label: 'YouTube blog (2021): Reimagining video infrastructure', url: 'https://blog.youtube/inside-youtube/new-era-video-infrastructure/' },
  argos: { label: 'Google, ASPLOS 2021: Warehouse-scale video acceleration', url: 'https://research.google/pubs/warehouse-scale-video-acceleration-co-design-and-deployment-in-the-wild/' },
  vitess: { label: 'Vitess docs: history (why YouTube built it)', url: 'https://vitess.io/docs/overview/history/' },
  hs2008: { label: 'High Scalability (2008): YouTube Architecture, notes on a 2007 YouTube talk', url: 'https://highscalability.com/blog/2008/3/12/youtube-architecture.html' },
  colossus: { label: 'Google Cloud blog (2021): Colossus under the hood', url: 'https://cloud.google.com/blog/products/storage-data-transfer/a-peek-behind-colossus-googles-file-system' },
  ggc: { label: 'Google support: Introduction to Google Global Cache', url: 'https://support.google.com/interconnect/answer/9058809' },
  edges: { label: 'Google Cloud blog (2021): understanding the network edge', url: 'https://cloud.google.com/blog/products/networking/understanding-google-cloud-network-edge-points' },
  upload: { label: 'YouTube Data API: resumable uploads', url: 'https://developers.google.com/youtube/v3/guides/using_resumable_upload_protocol' },
  abr: { label: 'web.dev case study: YouTube and the Media Capabilities API', url: 'https://web.dev/case-studies/youtube-media-capabilities' },
  recs: { label: 'Google, RecSys 2016: Deep neural networks for YouTube recommendations', url: 'https://research.google/pubs/deep-neural-networks-for-youtube-recommendations/' },
  procella: { label: 'Google, VLDB 2019: Procella, serving and analytical data at YouTube', url: 'https://research.google/pubs/procella-unifying-serving-and-analytical-data-at-youtube/' },
  views: { label: 'YouTube Help: how engagement metrics are counted', url: 'https://support.google.com/youtube/answer/2991785' },
  net2019: { label: 'Google Cloud blog: an update on Sunday’s service disruption (June 2019)', url: 'https://cloud.google.com/blog/topics/inside-google-cloud/an-update-on-sundays-service-disruption' },
  auth2020: { label: 'Google incident report 20013 (14 December 2020)', url: 'https://status.cloud.google.com/incident/zall/20013' },
  press2020: { label: 'TechRadar (Dec 2020): YouTube and other Google services down', url: 'https://www.techradar.com/news/google-suite-youtube-and-other-services-are-down' },
  ripe: { label: 'RIPE NCC: YouTube hijacking case study (2008)', url: 'https://www.ripe.net/about-us/news/youtube-hijacking-a-ripe-ncc-ris-case-study/' },
};

export const ORDER = ['player', 'edge', 'origin', 'web', 'cache', 'database', 'thumbs', 'recs', 'events', 'upload', 'queue', 'transcode', 'search', 'safety'];

export const COMPONENTS = {
  player: {
    icon: '📱', title: 'Player (the app on your device)', diagramIds: ['viewers'], real: 'Web, mobile and TV apps',
    what: 'Fetches the video in small pieces, decides which quality to ask for next and reports what happened during playback.',
    how: { level: 'documented', text: 'The same video exists in several resolutions and codecs, and the player switches between them as conditions change (adaptive bitrate). YouTube has written that it used the browser’s Media Capabilities API to stop that logic choosing resolutions a device cannot decode smoothly.' },
    why: 'The network under a phone changes every second. A fixed quality either stalls or wastes bandwidth.',
    scale: 'Every viewer brings their own player, so the smartest scaling decisions can live here at no server cost.',
    tradeoff: 'Dropping quality keeps playback going, but viewers notice.',
    notPublic: ['The current bitrate-selection algorithm.'], sources: ['abr'],
  },
  edge: {
    icon: '📡', title: 'Edge caches', diagramIds: ['edge'], real: 'Google Global Cache and edge points of presence',
    what: 'Servers close to viewers, many inside internet providers’ own networks, holding copies of popular content.',
    how: { level: 'documented', text: 'Google supplies cache hardware to internet providers. Its documentation says typically 70 to 90% of cacheable traffic can be served from these caches, and its cloud blog says popular static content such as YouTube is held on them.' },
    why: 'Video is enormous. The cheapest and fastest byte is the one that never crosses a long-distance link.',
    scale: 'Place more nodes in more networks. Capacity grows near the viewers who need it.',
    tradeoff: 'Only popular content fits. The long tail still travels from further away.',
    notPublic: ['How YouTube picks a cache for each viewer and what it evicts.'], sources: ['ggc', 'edges'],
  },
  origin: {
    icon: '🎞️', title: 'Video storage and origin', diagramIds: ['video', 'storage'], real: 'Colossus, Google’s cluster file system',
    what: 'The permanent home of every video file in every rendition, and the source the edge fills itself from.',
    how: { level: 'documented', text: 'Google names YouTube as a user of Colossus. The hottest data is placed on flash; newly written data is spread across drives and moves to larger-capacity drives as it ages and cools.' },
    why: 'Most videos are rarely watched but must still play when someone asks. That needs very cheap, very durable storage.',
    scale: 'A single Colossus cluster is described as scaling to exabytes and tens of thousands of machines.',
    tradeoff: 'Cheap, dense disks are slow to read, so a cold video can take longer to start.',
    notPublic: ['How many copies or which erasure coding YouTube uses for video.'], sources: ['colossus'],
  },
  web: {
    icon: '⚙️', title: 'Web and API servers', diagramIds: ['web'], real: 'Stateless front-end tier (originally Python)',
    what: 'Builds pages and API responses: the video’s details, the address of its files, comments, what to watch next.',
    how: { level: 'reported', text: 'In 2007 this was Python behind Apache with a hardware load balancer. Notes from that talk say the Python code was usually not the bottleneck because it spent most of its time waiting on calls to other systems.' },
    why: 'One place to check who you are and assemble data from many back ends.',
    scale: 'Keep no state on the server, then add machines.',
    tradeoff: 'Every extra back-end call adds latency and one more thing that can fail.',
    notPublic: ['Today’s service boundaries and languages.'], sources: ['hs2008'],
  },
  cache: {
    icon: '⚡', title: 'Metadata cache', diagramIds: ['mcache'], real: 'In-memory cache in front of the database',
    what: 'Keeps the hottest database rows in memory.',
    how: { level: 'reported', text: 'Notes on the 2007 talk describe caching at several levels: rows cached in the database, fully built Python objects, and pre-generated HTML for expensive page blocks.' },
    why: 'A popular video’s title and counts are read millions of times and change rarely.',
    scale: 'Add nodes and spread keys across them.',
    tradeoff: 'Cached data can be stale, and losing cache nodes dumps their load onto the database at once.',
    notPublic: ['Current caching layers.'], sources: ['hs2008'],
  },
  database: {
    icon: '🗄️', title: 'Metadata database', diagramIds: ['db'], real: 'MySQL, sharded, with Vitess in front',
    what: 'Users, channels, video records, comments, subscriptions. Not the video files themselves.',
    how: { level: 'documented', text: 'The Vitess project’s history says YouTube went from one primary, to adding replicas, to sharding, with routing logic in the application. Vitess, created at YouTube in 2010, moved that routing into a proxy between the application and MySQL. It later became a CNCF project and graduated in 2019.' },
    why: 'Relationships and correctness matter for this data, and the team already ran MySQL well.',
    scale: 'Replicas for reads, shards for writes and size, a proxy so the application does not need to know where rows live.',
    tradeoff: 'Joins and transactions across shards become hard or impossible, and replicas lag behind.',
    notPublic: ['How much of YouTube still runs on this today. Some reports say parts moved to Google’s Spanner; no official statement was found while writing this.', 'Schema and shard keys.'], sources: ['vitess', 'hs2008'],
  },
  thumbs: {
    icon: '🖼️', title: 'Thumbnail store', diagramIds: ['thumb'], real: 'Bigtable (as of 2008)',
    what: 'Serves the small preview pictures. A single page shows dozens.',
    how: { level: 'reported', text: 'Notes from 2007 describe about four thumbnails per video, severe trouble serving so many small files from ordinary servers, and a move to Google’s Bigtable.' },
    why: 'Billions of tiny objects break file systems and web servers tuned for fewer, larger files.',
    scale: 'A distributed key-value store, with edge caching in front.',
    tradeoff: 'One more storage system to operate.',
    notPublic: ['Where thumbnails live today.'], sources: ['hs2008'],
  },
  recs: {
    icon: '🧠', title: 'Recommendations', diagramIds: ['recs'], real: 'Two-stage machine-learned ranking',
    what: 'Chooses the home page and “up next” videos.',
    how: { level: 'documented', text: 'A 2016 Google paper describes two stages: a deep model first narrows the huge catalogue to a set of candidates, then a separate model ranks them.' },
    why: 'Scoring every video for every viewer is impossible; narrowing first makes careful ranking affordable.',
    scale: 'Its own fleet, so heavy model work never competes with page serving or the database.',
    tradeoff: 'Expensive per request. If it fails, show something simple rather than nothing.',
    notPublic: ['The current models, features and weights.'], sources: ['recs'],
  },
  events: {
    icon: '📈', title: 'View counting and analytics', diagramIds: ['events'], real: 'Event pipeline, verification, Procella',
    what: 'Records what was watched, filters out fake activity and produces the numbers creators and pages show.',
    how: { level: 'documented', text: 'YouTube says it is constantly confirming and adjusting engagement events, may slow, freeze or change counts and discard low-quality playbacks, and that verified metrics can take days to settle. A 2019 paper describes Procella, a SQL engine serving statistics embedded in pages among other workloads, at hundreds of billions of queries a day.' },
    why: 'Counts affect ranking and money, so they must be checked, and checking cannot happen inside a page load.',
    scale: 'Append events to a stream and process them in parallel.',
    tradeoff: 'Numbers are eventually right, not instantly right.',
    notPublic: ['The fraud filters (publishing them would help cheaters).'], sources: ['views', 'procella'],
  },
  upload: {
    icon: '⬆️', title: 'Upload service', diagramIds: ['upload', 'creators'], real: 'Resumable upload protocol',
    what: 'Receives large files from creators over unreliable connections.',
    how: { level: 'documented', text: 'The public API starts a session and returns an upload address. If the connection breaks, the client asks which bytes arrived (the server answers 308 with a Range header) and continues from the next byte, backing off between retries on server errors.' },
    why: 'Restarting a multi-gigabyte upload from zero would drive creators away.',
    scale: 'Many receiving servers near uploaders; the session says where the file has got to.',
    tradeoff: 'The server must remember unfinished sessions, and expire them.',
    notPublic: ['Internal ingest design.'], sources: ['upload'],
  },
  queue: {
    icon: '📨', title: 'Work queue and scheduler', diagramIds: ['queue'], real: 'Global work queue over a task graph',
    what: 'Turns “a video arrived” into many small jobs and places them on machines.',
    how: { level: 'documented', text: 'The 2021 paper describes building a dependency graph of steps for each video and putting it in a global work queue. A video is generally processed near the uploader, but the scheduler can send it further away when local capacity is short.' },
    why: 'Upload spikes and machine failures should cause delay, not loss.',
    scale: 'Many workers pull from the queue; capacity is shared across data centres.',
    tradeoff: 'Publishing becomes asynchronous, so the product needs a “processing” state.',
    notPublic: [], sources: ['argos'],
  },
  transcode: {
    icon: '🎬', title: 'Transcoders', diagramIds: ['worker'], real: 'CPU workers, then Google’s Video Coding Unit (VCU)',
    what: 'Convert each upload into many resolutions and codecs.',
    how: { level: 'documented', text: 'Videos are split into independently decodable chunks processed in parallel. One task usually produces all outputs from a single decode. Google built a custom chip and reports 20 to 33 times better compute efficiency than its previous software system. VP9 costs about five times more to encode than H.264 but sends fewer bytes.' },
    why: 'More than 500 hours of video arrive every minute (2021 figure).',
    scale: 'More chunks in parallel; specialised hardware.',
    tradeoff: 'Custom silicon is a huge up-front investment that only pays off at enormous volume.',
    notPublic: ['Fleet size and the exact ladder of renditions.'], sources: ['argos', 'vcuBlog'],
  },
  search: {
    icon: '🔎', title: 'Search', diagramIds: [], real: 'A separate index, not the main database',
    what: 'Finds videos from words typed by the viewer. Not part of the simulator.',
    how: { level: 'general', text: 'Catalogue changes feed an inverted index that is queried independently of the metadata database, with ranking on top.' },
    why: 'A relational database is a poor full-text search engine.',
    scale: 'Shard the index and replicate it.',
    tradeoff: 'New videos take a little while to become searchable.',
    notPublic: ['YouTube’s search infrastructure and ranking.'], sources: [],
  },
  safety: {
    icon: '🛡️', title: 'Copyright and safety checks', diagramIds: [], real: 'Automated matching and review',
    what: 'Screens uploads for copyright matches and policy violations. Not part of the simulator.',
    how: { level: 'general', text: 'Checks run as steps in the upload pipeline and again later: fingerprint matching against reference material, classifiers, and human review for hard cases.' },
    why: 'Legal obligations and viewer safety are part of the business problem, not an afterthought.',
    scale: 'Asynchronous jobs that scale like transcoding.',
    tradeoff: 'Stricter checks delay publishing and sometimes flag innocent videos.',
    notPublic: ['How matching and classification work internally.'], sources: [],
  },
};

export const TRACES = {
  watch: {
    label: '▶️ Watch a video',
    steps: [
      { nodes: ['viewers', 'web'], edges: ['yt-page'], level: 'general', title: 'Ask for the watch page', text: 'The app requests the video’s details. The request is small; the video itself comes later.' },
      { nodes: ['web', 'mcache', 'db'], edges: ['yt-cache', 'yt-db'], level: 'general', title: 'Gather the metadata', text: 'Title, channel and file addresses come from the cache, and from the database only on a miss.' },
      { nodes: ['web', 'recs'], edges: ['yt-recs'], level: 'documented', title: 'Pick what is up next', text: 'Candidates are generated, then ranked. If this step is slow, a good design shows a simpler list instead of waiting.' },
      { nodes: ['viewers', 'thumb'], edges: ['yt-thumb'], level: 'general', title: 'Load dozens of thumbnails', text: 'Small images are served from edge caches, backed by their own store.' },
      { nodes: ['viewers', 'edge'], edges: ['yt-edge'], level: 'documented', title: 'Stream from nearby', text: 'The player fetches video pieces from a cache close by and raises or lowers quality as the connection changes.' },
    ],
  },
  miss: {
    label: '🕸️ An unpopular video',
    steps: [
      { nodes: ['viewers', 'edge'], edges: ['yt-edge'], level: 'general', title: 'The nearby cache does not have it', text: 'Almost nobody has watched this one, so there was no reason to keep a copy here.' },
      { nodes: ['edge', 'video'], edges: ['yt-fill'], level: 'documented', title: 'Fetch from the origin', text: 'The pieces come from your own storage and video servers, further away. This is the long tail: little traffic each, enormous in number.' },
      { nodes: ['video', 'storage'], edges: ['yt-store'], level: 'documented', title: 'Read from cold storage', text: 'Old, rarely read data sits on large cheap drives; hot data sits on flash.' },
    ],
  },
  upload: {
    label: '⬆️ Upload a video',
    steps: [
      { nodes: ['creators', 'upload'], edges: ['yt-up'], level: 'documented', title: 'Resumable upload', text: 'The file goes up in a session. If the connection drops, it resumes from the last byte received.' },
      { nodes: ['upload', 'storage'], edges: ['yt-raw'], level: 'general', title: 'Keep the original', text: 'The untouched source is stored first, so it can be re-encoded later with better codecs.' },
      { nodes: ['upload', 'queue'], edges: ['yt-queue'], level: 'documented', title: 'Plan the work', text: 'A graph of processing steps goes into a work queue.' },
      { nodes: ['queue', 'worker'], edges: ['yt-work'], level: 'documented', title: 'Transcode chunks in parallel', text: 'Many workers each take a short chunk and produce all the resolutions for it. A failed chunk is simply retried elsewhere.' },
      { nodes: ['worker', 'storage', 'video'], edges: ['yt-out', 'yt-store'], level: 'general', title: 'Publish', text: 'The finished renditions are stored, the video is marked playable and the creator sees it go live.' },
    ],
  },
  count: {
    label: '🔢 Count a view',
    steps: [
      { nodes: ['viewers', 'web'], edges: ['yt-page'], level: 'general', title: 'The player reports playback', text: 'Playback events are sent while you watch.' },
      { nodes: ['web', 'events'], edges: ['yt-events'], level: 'general', title: 'Append, do not update', text: 'Events are appended to a stream. Nothing locks a counter row while the viewer waits.' },
      { nodes: ['events', 'db'], edges: ['yt-agg'], level: 'documented', title: 'Verify, then add up', text: 'Suspicious playbacks are discarded and totals written in batches. YouTube says verified numbers can take days to settle.' },
    ],
  },
};

export const GLOSSARY = [
  { term: 'Transcoding', icon: '🎬', text: 'Converting one uploaded file into other resolutions and compression formats.' },
  { term: 'Codec', icon: '🧬', text: 'The compression method (H.264, VP9, AV1). Newer ones send fewer bytes but cost more to encode.' },
  { term: 'Rendition', icon: '🪜', text: 'One version of a video, such as 720p in VP9. All of them together form the “ladder”.' },
  { term: 'Adaptive bitrate', icon: '📶', text: 'The player switching renditions between chunks to match the network.' },
  { term: 'Origin', icon: '🏠', text: 'Your own servers and storage, as opposed to the caches near viewers.' },
  { term: 'CDN / edge cache', icon: '📡', text: 'Copies kept close to viewers so bytes travel a short way.' },
  { term: 'Cache offload', icon: '📊', text: 'The share of traffic the caches serve so the origin does not have to.' },
  { term: 'Long tail', icon: '🕸️', text: 'The huge number of videos that are each watched rarely.' },
  { term: 'Replica', icon: '👯', text: 'A copy of a database that follows the primary. Good for reads; replays every write.' },
  { term: 'Replica lag', icon: '🐢', text: 'How far behind the primary a copy is. A comment you just posted may seem to vanish.' },
  { term: 'Sharding', icon: '🧩', text: 'Splitting rows across many database servers so writes and size can grow.' },
  { term: 'Failover', icon: '🔄', text: 'Promoting a standby when the active server dies. Writes pause briefly.' },
  { term: 'Graceful degradation', icon: '🪂', text: 'Giving a poorer but working answer when a part fails.' },
  { term: 'Blast radius', icon: '💥', text: 'How much breaks when one thing breaks.' },
  { term: 'Egress', icon: '💸', text: 'Data leaving your network, usually billed per gigabyte. For video it dominates the bill.' },
];

export const NOT_PUBLIC = [
  'Server counts, per-server capacity, traffic by region and the cost of running YouTube.',
  'The current database layout, shard keys and how much has moved off MySQL/Vitess.',
  'How viewers are steered to caches, and what the caches keep or evict.',
  'Recommendation, search, copyright and anti-fraud internals.',
];

export const ASSUMPTIONS = [
  { name: 'Server capacities', value: 'edge 200 Gbps · origin 40 Gbps · web 2,000 req/s · recommendations 500 req/s', note: 'Invented round numbers.' },
  { name: 'More capacities', value: 'database 5,000 q/s · cache 100K reads/s · thumbnails 20K/s · events 50K/s · upload 10 Gbps', note: 'Invented round numbers.' },
  { name: 'Transcoder speed', value: 'CPU 2 video-seconds/s · accelerator 20× that', note: 'The 20× follows the low end of Google’s published 20–33×; the base speed is invented.' },
  { name: 'Per viewer', value: '3 Mbps · 0.02 page requests/s · 0.2 thumbnails/s · a new view every 5 minutes', note: 'Invented.' },
  { name: 'Database traffic', value: '5 reads per page · 92% cache hit · 3 writes per view if counted inline', note: 'Invented.' },
  { name: 'VP9', value: '30% fewer bytes · 5× extra encoding work', note: 'The 5× is from YouTube’s 2021 post; 30% is a teaching figure.' },
  { name: 'Edge offload', value: 'up to 97% of popular traffic (own edge) · 92% (rented CDN) · 0% of the long tail', note: 'Invented. Google’s documentation says 70–90% of cacheable traffic for Global Cache.' },
  { name: 'Failover', value: 'about 5 seconds of paused writes', note: 'Compressed so you can watch it.' },
  { name: 'Prices', value: 'egress $0.002–0.02/GB · $150–1,200 per server-month · storage $0.01/GB-month', note: 'Invented. Not Google’s or any provider’s prices.' },
  { name: 'Server tiles', value: 'at most 24 per tier, 12 database shards', note: 'Above that, one tile stands for a group of servers.' },
];
