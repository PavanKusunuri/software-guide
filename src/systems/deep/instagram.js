export default {
  reqs: {
    fn: [
      '**Post** a photo or video with a caption.',
      '**Follow** and unfollow accounts.',
      '**See a feed** of posts from accounts you follow, plus suggestions.',
      '**Like and comment**, and see counts update.',
    ],
    nfn: [
      '**Feed opens in well under a second**: it is the home screen.',
      '**Reads dominate writes** by a large factor.',
      '**Media is large and permanent**: never lose a photo.',
      '**A few accounts are huge**, so the design must survive extreme skew in follower counts.',
    ],
    est: {
      title: 'Feed arithmetic (worked example)',
      note: 'Assumptions are invented for practice. They are not Instagram figures.',
      rows: [
        ['Daily active users', '50 million', 'Assumption.'],
        ['Feed opens per user per day', '10', 'Assumption.'],
        ['Feed reads per day', '500 million', '50M × 10.'],
        ['Average feed read rate', '500M ÷ 86,400 ≈ 5,800 / s', 'Peaks are several times higher.'],
        ['New posts per day', '5 million ≈ 58 / s', 'Assumption. Writes are rare compared with reads.'],
        ['Average followers per account', '200', 'Assumption.'],
        ['Fan-out writes per day', '5M × 200 = 1 billion ≈ 11,600 / s', 'Cost of pushing each post into every follower’s feed list.'],
        ['A celebrity with 50M followers', '1 post → 50,000,000 list writes', 'Why fan-out on write breaks for huge accounts.'],
        ['Media stored per day', '5M × ~3 MB (all sizes) ≈ 15 TB', 'Assumption: several resized versions per photo.'],
      ],
    },
  },

  components: [
    { icon: '📱', n: 'Mobile client', what: 'The app: shows the feed, uploads media and keeps a small local cache.', why: 'Most users are on phones with unreliable networks, so the client does real work to hide delay.', build: 'Compress and resize the photo on the device before uploading. Show the new post immediately (“optimistic UI”) and sync in the background. Cache the last feed so the app opens instantly.', scale: 'Fetch the feed in **pages** and prefetch the next page and images while the user scrolls.' },
    { icon: '🚪', n: 'API gateway and application servers', what: 'Stateless servers that authenticate the user and handle requests such as “create post” and “get feed”.', why: 'Keeps business logic in one place, and lets you add servers when traffic grows.', build: 'Run identical stateless servers behind a load balancer. Instagram’s early stack used Django with PostgreSQL, which shows a plain web framework goes a long way.', scale: 'Scale horizontally. Keep the **feed read path** separate from the **write path** so a burst of uploads cannot slow down scrolling.' },
    { icon: '🖼️', n: 'Media upload and processing', what: 'Receives the original image or video and produces several **resized versions**.', why: 'A 4000-pixel photo is wasted on a thumbnail. Different screens need different sizes.', build: 'Upload straight to object storage (pre-signed URL). A queue triggers workers that create variants (thumbnail, feed size, full size) and strip sensitive metadata such as GPS. Store the keys on the post.', scale: 'Image work is CPU-bound and bursty, so put it behind a queue with autoscaling workers.' },
    { icon: '🗄️', n: 'Object storage and CDN', what: 'Durable storage for media, with a CDN in front that serves it from locations near users.', why: 'Photos are the bulk of the bytes. Serving them from your app servers would be slow and expensive.', build: 'Name objects by content or ID (`media/{postId}/{size}.jpg`). Serve through the CDN with long cache lifetimes, since a given version never changes.', scale: 'Cache hit ratio drives cost. Use modern, smaller image formats where devices support them.' },
    { icon: '🧾', n: 'Post database', what: 'The system of record for posts: author, caption, media keys, time.', why: 'Everything else (feeds, counts) is derived from it.', build: 'Start with one relational database. Later **shard** by user or post ID. Use **time-sortable unique IDs** so posts sort by time without a separate column; Instagram described generating such IDs inside PostgreSQL for its shards.', scale: 'Pick a shard key that avoids hot spots. Keep a replica for reads and failover.' },
    { icon: '🕸️', n: 'Social graph store', what: 'Who follows whom, in both directions: “who do I follow?” and “who follows me?”.', why: 'Fan-out needs the follower list; the feed needs the following list.', build: 'Store edges `(follower, followee, created_at)` with an index in each direction. Cache hot lists in memory.', scale: 'Accounts with millions of followers have enormous lists: store and page them, never load them whole.' },
    { icon: '📣', n: 'Fan-out workers and queue', what: 'On a new post, workers read the author’s followers and add the post ID to each follower’s feed list.', why: 'Doing the work at write time makes reading a feed a cheap lookup.', build: 'The post service publishes a “post created” event. Workers consume it in **batches** (for example thousands of followers per task) and write to the feed cache. Make the task idempotent so a retry does not duplicate entries.', scale: 'Use **hybrid fan-out**: push for normal accounts, but for huge accounts skip the push and merge their recent posts at read time. Skip inactive users too.' },
    { icon: '⚡', n: 'Feed cache', what: 'A per-user list of recent post IDs held in memory.', why: 'Reading it is one fast lookup instead of querying every followed account.', build: 'Store a capped list of IDs (not full posts) per user in an in-memory store. Rebuild it from the database if it is missing (a cold start).', scale: 'Memory is the cost: cap the length and expire inactive users. Treat the cache as **rebuildable**, never as the only copy.' },
    { icon: '🧠', n: 'Ranking service', what: 'Scores candidate posts and returns the best ones in order.', why: 'Users follow far more content than they can read. Ordering by predicted interest beats pure chronology for engagement.', build: 'Meta describes recommendation systems as stages: **candidate generation** (find a few thousand candidates cheaply) then **ranking** (score them with heavier models), then final filters. For a first version rank by recency plus simple signals like past likes.', scale: 'Ranking runs on every feed request, so latency budgets are tight. Precompute and cache features, and use cheap models early, expensive ones late.' },
    { icon: '📰', n: 'Feed service (read path)', what: 'Assembles one page of feed: gets candidate IDs, ranks them, loads post details and returns them.', why: 'It is the single place that turns raw lists into what the user sees.', build: 'Steps: read the user’s feed list → add posts from huge accounts → rank → **hydrate** (fetch author, media URLs, counts) → return a page plus a **cursor**.', scale: 'Fetch hydration data in parallel. Return partial results rather than failing if one dependency is slow.' },
    { icon: '❤️', n: 'Likes and comments', what: 'Records reactions and shows counts.', why: 'Engagement is the heart of the product and feeds the ranking model.', build: 'Write each like as a row keyed by `(post, user)` with a unique constraint so double taps do not double count. Maintain approximate counters asynchronously.', scale: 'Hot posts create hot rows. Batch counter updates and show slightly stale numbers.' },
    { icon: '🔔', n: 'Notifications', what: 'Tells users about likes, comments and new followers.', why: 'Brings people back to the app.', build: 'Consume the same event stream, group similar events (“12 people liked your post”) and send through the phone platforms’ push services.', scale: 'Rate limit per user so a viral post does not spam one person with thousands of pushes.' },
  ],

  concepts: [
    { t: 'Fan-out on write vs fan-out on read', body: '**On write (push):** when someone posts, copy the post ID into every follower’s feed list. Reads are cheap; writes are heavy. **On read (pull):** when you open the app, fetch recent posts from everyone you follow and merge. Writes are cheap; reads are heavy. Most real systems use a **hybrid**: push for normal accounts, pull for very large ones. The Twitter case study in this section shows the same idea.' },
    { t: 'Candidate generation then ranking', body: 'You cannot score every post ever made, so a first stage cheaply narrows millions to a few hundred or thousand candidates, and a second stage scores them with a richer model. Meta’s Explore write-up describes exactly this two-stage split. The feed follows the same general shape; its exact current design is not published in the sources checked.' },
    { t: 'Cursor pagination', body: 'Instead of “page 3” (which shifts when new posts arrive), the server returns an opaque **cursor** such as the ID of the last item. The next request says “give me items after this cursor”. It is stable, fast, and avoids duplicates.' },
    { t: 'Time-sortable IDs', body: 'If IDs begin with a timestamp, sorting by ID is sorting by time, and each shard can generate IDs without a central counter. Instagram described an ID made of a timestamp, a shard number and a sequence number.' },
    { t: 'Hydration', body: 'Lists store only **IDs**. “Hydration” means looking those IDs up to fetch the real data (author name, image URL, like count). It keeps cached lists tiny and lets counts stay fresh.' },
    { t: 'Eventual consistency', body: 'After you post, your followers may see it a moment later, and a like count may lag. This is acceptable for social feeds, and it is what lets the system be fast and highly available. The exception: **you must see your own post immediately** (read-your-writes), which the client handles by showing it locally.' },
    { t: 'Cold start and cache rebuild', body: 'A user who has not opened the app for months has no feed list. Build it on demand from the graph and recent posts, then cache it. Never fan out to inactive users.' },
    { t: 'Hot keys and skew', body: 'A handful of accounts get a huge share of the traffic. Spreading data by hashing the key does not help when one key is much hotter than all others, so use caching, replication of hot items and special-case handling.' },
  ],

  code: [
    {
      title: 'Core API (sketch)', lang: 'HTTP',
      src: `POST /v1/media                    -> { mediaId, uploadUrl }     (upload bytes there)
POST /v1/posts                    body: { mediaId, caption }  -> 201
GET  /v1/feed?limit=20&cursor=abc -> { posts: [...], nextCursor }
POST /v1/users/{id}/follow        -> 204
PUT  /v1/posts/{id}/like          -> 204   (idempotent)`,
    },
    {
      title: 'Tables (sketch)', lang: 'SQL',
      src: `CREATE TABLE posts (
  id         BIGINT PRIMARY KEY,      -- time-sortable
  author_id  BIGINT NOT NULL,
  caption    TEXT,
  media_key  TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL
);
CREATE TABLE follows (
  follower_id BIGINT, followee_id BIGINT, created_at TIMESTAMP,
  PRIMARY KEY (follower_id, followee_id)
);
CREATE INDEX follows_by_followee ON follows (followee_id, follower_id);
CREATE TABLE likes (
  post_id BIGINT, user_id BIGINT,
  PRIMARY KEY (post_id, user_id)      -- a double tap cannot double count
);`,
    },
    {
      title: 'Fan-out worker (pseudocode)', lang: 'pseudocode',
      src: `on PostCreated(post):
  if followerCount(post.author) > BIG_ACCOUNT_LIMIT:
      return                          # pull at read time instead
  for batch in followersOf(post.author, batchSize=1000):
      for follower in batch:
          if isActive(follower):
              feedCache.lpush(follower, post.id)
              feedCache.ltrim(follower, 0, MAX_FEED - 1)   # keep it capped`,
    },
  ],

  build: [
    { h: 'Monolith with a pull feed', t: 'One web app and one database. The feed is `SELECT ... WHERE author IN (people I follow) ORDER BY created_at DESC LIMIT 20`. Simple and correct, fine for thousands of users.' },
    { h: 'Move media to object storage and a CDN', t: 'Upload originals to object storage, generate resized versions, serve through a CDN. The database now stores only keys.' },
    { h: 'Cache the feed', t: 'Add an in-memory cache for feeds and hot data. Expire entries and rebuild them on a miss.' },
    { h: 'Add fan-out on write', t: 'When the “select ... in” query gets slow, push post IDs into per-user lists via a queue and workers. Reads become one lookup plus hydration.' },
    { h: 'Handle huge accounts with a hybrid', t: 'Stop pushing for accounts over a follower threshold you choose by measuring, and merge their latest posts at read time.' },
    { h: 'Shard the databases', t: 'Shard posts and edges by a key that spreads load, with time-sortable IDs so each shard can mint IDs independently.' },
    { h: 'Add ranking', t: 'Introduce candidate generation and a ranking model behind a feature store. Start simple, A/B test every change, and keep a chronological fallback.' },
    { h: 'Observe and protect', t: 'Track feed latency percentiles, cache hit ratio, fan-out lag (time from post to appearing in feeds) and error budgets.' },
  ],

  mistakes: [
    '**Fanning out to millions of followers synchronously.** Always go through a queue and treat huge accounts specially.',
    '**Storing whole posts in feed lists.** Store IDs and hydrate, or every edit has to be copied everywhere.',
    '**Offset pagination.** “Page 3” duplicates or skips items as new posts arrive; use cursors.',
    '**Treating the cache as the source of truth.** It must be rebuildable from the database.',
    '**Shipping a ranking model with no fallback.** When the model service is slow, serve a recent-first feed rather than an error.',
  ],
};
