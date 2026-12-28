export default {
  reqs: {
    fn: [
      '**Post a tweet** and have it appear on followers’ timelines.',
      '**Show a home timeline**: recent tweets from the accounts you follow, newest first.',
      '**Follow and unfollow**, and have timelines react.',
      '**Delete** a tweet so it disappears everywhere.',
    ],
    nfn: [
      '**Reads vastly outnumber writes**, so reading must be very cheap.',
      '**Low latency**: opening the app should feel instant.',
      '**Highly available**: a slightly stale timeline is better than an error.',
      '**Eventual consistency is acceptable**: a follower may see a tweet a moment late.',
    ],
    est: {
      title: 'Why fan-out on write pays off (worked example)',
      note: 'All numbers are invented for practice. They are not Twitter figures.',
      rows: [
        ['Tweets posted per day', '100 million', 'Assumption.'],
        ['Timeline reads per day', '10 billion', 'Assumption: 100× more reads than writes.'],
        ['Average followers per account', '200', 'Assumption.'],
        ['Fan-out writes per day', '100M × 200 = 20 billion list inserts', 'Cheap, small, in-memory writes done in the background.'],
        ['Cost if built at read time', '10B reads × a query across ~200 followed accounts', 'Every read becomes a heavy database query. This is the cost fan-out avoids.'],
        ['One account with 50 million followers', '50 million inserts for one tweet', 'This is why very popular accounts need the hybrid path.'],
      ],
    },
  },
  components: [
    { icon: '✍️', n: 'Tweet write API', what: 'Accepts a new tweet, validates it, assigns it a unique ID and stores it.', why: 'It must answer quickly. The expensive fan-out happens afterwards, not while the author waits.', build: 'Generate a **time-sortable unique ID**, write the tweet to the tweet store, publish a “tweet created” event to a queue, and return. Do not fan out inside the request.', scale: 'Stateless servers behind a load balancer. The queue absorbs bursts.' },
    { icon: '🗄️', n: 'Tweet store', what: 'The durable source of truth for tweet text, author and time.', why: 'Timelines only hold IDs. Something must hold the actual content.', build: 'A key-value or wide-column store keyed by tweet ID. Tweets are mostly written once and never edited, which makes caching and replication easy.', scale: 'Shard by tweet ID. Put a cache in front, because popular tweets are read many times.' },
    { icon: '🕸️', n: 'Social graph service', what: 'Answers “who follows X?” and “whom does X follow?”.', why: 'Fan-out needs the follower list of the author. The read path may need the followee list.', build: 'Store edges in both directions (follower→followee and followee→follower) so each question is one lookup. Paginate large follower lists.', scale: 'Shard by user ID. Hot accounts have enormous lists, so read them in batches.' },
    { icon: '📬', n: 'Queue and fan-out workers', what: 'Consume “tweet created” events and write the tweet ID into each follower’s timeline list.', why: 'This is where the heavy work moves to, off the request path.', build: 'Workers read the author’s followers in batches and push the ID into each follower’s list. Make each push **idempotent** (do not add the same ID twice) so a retry is harmless.', scale: 'Add workers as the queue backlog grows. A single huge account can saturate the queue, which is why it gets the hybrid treatment.' },
    { icon: '⚡', n: 'Timeline cache (Redis)', what: 'One list per user holding the IDs of recent tweets for their home timeline.', why: 'It turns “build my timeline” into “read one list”. Twitter’s talk describes timelines held in Redis.', build: 'Use a list or sorted set per user, newest first, **capped to a fixed length** (trim the oldest on each insert) so memory stays bounded.', scale: 'Shard by user ID. Replicate for availability. Inactive users’ lists can be dropped and rebuilt on demand.' },
    { icon: '📰', n: 'Timeline service (read path)', what: 'Builds the page you see: reads your ID list, merges in popular-account tweets, hydrates and filters.', why: 'It is the one thing every app open depends on.', build: 'Read your cached list, fetch recent tweets of the popular accounts you follow, merge by ID/time, **hydrate** the IDs into full tweets, remove deleted or blocked content, and return a page with a cursor.', scale: 'Stateless. Parallelise the hydration calls. Return a partial page rather than waiting on one slow dependency.' },
    { icon: '💧', n: 'Hydration layer', what: 'Turns tweet IDs into full objects: text, author profile, counts, media links.', why: 'Keeping lists to bare IDs keeps them small, and lets edits to a profile or counts show up without rewriting any timeline.', build: 'Batch-fetch tweets and users by ID from caches first, then the stores. Fetch in parallel.', scale: 'This layer sees the largest read volume, so it is where caching matters most.' },
    { icon: '🌟', n: 'Popular-account path', what: 'For accounts with huge follower counts, tweets are not pushed into every follower list.', why: 'Writing one tweet into millions of lists is too expensive and slow.', build: 'Mark such accounts. At read time, fetch their latest tweets and merge them into the follower’s precomputed list. Reports of the talk describe this hybrid; the exact threshold is not confirmed, so choose one from your own measurements.', scale: 'It trades extra work per read for far less work per write, only for the few accounts that need it.' },
  ],
  concepts: [
    { t: 'Fan-out on write vs fan-out on read', body: '**Fan-out on write (push)** does the work when a tweet is posted: copy its ID to every follower’s list. Reads are trivial. **Fan-out on read (pull)** does nothing at post time and, when you open the app, queries every account you follow and merges. Writes are trivial, reads are heavy. Because reads vastly outnumber writes, push wins for ordinary accounts.' },
    { t: 'Hybrid fan-out', body: 'Push is wasteful for an account with millions of followers (a huge write burst, and most of those followers may be inactive). Pull is wasteful for everyone else. So use **push for most accounts and pull for the few huge ones**, then merge the two at read time.' },
    { t: 'Write amplification', body: 'One tweet becomes as many writes as the author has followers. Capacity planning is about the **worst burst**, such as several popular accounts tweeting during a big event, not the average.' },
    { t: 'IDs, not content, in the cache', body: 'A list of tweet IDs is tiny. The content is fetched (**hydrated**) at read time. This means a deleted tweet, an edited profile or a changed like count is fixed in one place and every timeline reflects it.' },
    { t: 'Bounded, rebuildable cache', body: 'The timeline cache is **not** the source of truth. It is capped in length and can be thrown away. If a user’s list is missing, rebuild it from the social graph and tweet store. Design every cache this way: losing it must be slow, never wrong.' },
    { t: 'Eventual consistency', body: 'Fan-out runs in the background, so a follower might see a tweet a second after another follower. For a timeline this is fine. For a bank balance it would not be. Choose the consistency level by what the data means.' },
    { t: 'Cursor pagination', body: 'Timelines change while you scroll. Page by “tweets older than this ID” rather than “page 3”, so new tweets arriving do not shift or duplicate items.' },
    { t: 'Unfollow, delete and block', body: 'Precomputed lists go stale. Handle these by **filtering at read time** (drop IDs of deleted tweets or blocked authors during hydration) and, optionally, cleaning lists in the background.' },
  ],
  code: [
    {
      title: 'Fan-out worker (sketch)', lang: 'JavaScript',
      src: `// Runs for each "tweet created" event.
const MAX_LEN = 800;   // example cap; choose from your own memory budget

async function fanOut({ tweetId, authorId }) {
  if (await isPopular(authorId)) return;      // popular accounts are merged at read time

  for await (const batch of followersOf(authorId, { pageSize: 1000 })) {
    const pipe = redis.pipeline();
    for (const followerId of batch) {
      const key = 'timeline:' + followerId;
      pipe.lpush(key, tweetId);               // newest first
      pipe.ltrim(key, 0, MAX_LEN - 1);        // keep the list bounded
    }
    await pipe.exec();                         // batching = far fewer round trips
  }
}`,
    },
    {
      title: 'Read path (sketch)', lang: 'JavaScript',
      src: `async function homeTimeline(userId, cursor, limit = 50) {
  const ids = await redis.lrange('timeline:' + userId, 0, limit - 1);   // 1. precomputed IDs

  const popular = await recentTweetsFromPopularFollowees(userId);       // 2. pull path
  const merged = mergeNewestFirst(ids, popular, cursor).slice(0, limit);

  const tweets = await hydrate(merged);                                  // 3. IDs -> full tweets
  return tweets.filter((t) => !t.deleted && !isBlocked(userId, t.authorId));
}`,
    },
  ],
  build: [
    { h: 'Start with the naive pull design', t: 'Store tweets and follows in one database. Build the timeline with a join at read time. It works for a few thousand users and teaches you where it breaks.' },
    { h: 'Add a cache of tweet IDs', t: 'Precompute each user’s list on write using a background worker. Cap its length. Keep the database as the source of truth.' },
    { h: 'Hydrate at read time', t: 'Store only IDs in lists. Add batched, cached lookups for tweets and users.' },
    { h: 'Move fan-out to a queue', t: 'Return from the post request immediately. Let workers fan out, with idempotent inserts and retries.' },
    { h: 'Measure, then add the hybrid path', t: 'Find the accounts that dominate write cost. Switch only those to read-time merging.' },
    { h: 'Handle the edges', t: 'Deletes, blocks, cold caches and rebuilds, cursor pagination, and monitoring of queue lag.' },
  ],
  mistakes: [
    '**Fanning out inside the post request.** The author waits, and a popular account times out.',
    '**Putting full tweets in every list.** Memory explodes and edits cannot propagate.',
    '**Unbounded lists.** Always cap and trim.',
    '**Treating the cache as the source of truth.** It must be rebuildable.',
    '**Page-number pagination** on a feed that keeps changing.',
    '**Ignoring queue lag.** If fan-out falls behind, timelines silently go stale: alert on it.',
  ],
};
