export default {
  reqs: {
    fn: [
      '**Stream any track** quickly and without interruption.',
      '**Recommend music**: personalised playlists and suggestions.',
      '**Search** tracks, artists and playlists.',
      '**Playlists and library** sync across devices.',
    ],
    nfn: [
      '**Fast start**: playback begins almost immediately.',
      '**Resilient** to changing network quality.',
      '**Fresh and relevant** recommendations, including for brand-new tracks.',
      '**Scales to very large catalogues and listener counts.**',
    ],
    est: {
      title: 'Why precompute recommendations? (worked example)',
      note: 'All numbers are invented for practice. They are not Spotify figures.',
      rows: [
        ['Users', '100 million', 'Assumption.'],
        ['Tracks in catalogue', '100 million', 'Assumption.'],
        ['Scoring every track for every user', '10¹⁶ pairs', 'Far too many to compute on demand.'],
        ['Precomputed playlist', '30 tracks × 100 million users = 3 billion IDs', 'Small, stored and refreshed on a schedule.'],
        ['Opening the playlist', 'One key lookup', 'The heavy work happened earlier, offline.'],
      ],
    },
  },
  components: [
    { icon: '📱', n: 'Client app', what: 'Plays audio, shows playlists and records what you do.', why: 'It is both the player and the main source of signals.', build: 'Buffer ahead, switch quality on bad networks, cache recently played audio, and log events (play, skip, save) in batches.', scale: 'Respect battery and data limits.' },
    { icon: '📝', n: 'Event pipeline', what: 'Collects plays, skips, saves and playlist adds from every client.', why: 'These events are the raw material for recommendations.', build: 'Send events to a durable log or queue, then process them in batch and stream jobs. Include user ID, track ID, timestamp and how long it was played (a skip after 5 seconds means something different from a full listen).', scale: 'Very high write volume. Use partitioned logs and keep events small.' },
    { icon: '🧮', n: 'Feature and data storage', what: 'Stores prepared data for models: listening histories, track metadata, embeddings.', why: 'Models need the same prepared inputs in training and in serving.', build: 'Build derived tables offline, store per-user and per-track vectors, and version them.', scale: 'Large-scale batch storage plus a fast lookup store for serving.' },
    { icon: '🤝', n: 'Collaborative filtering model', what: 'Learns from patterns of who listens to what: people like you also played…', why: 'Write-ups of Discover Weekly describe it as one of three signals.', build: 'Represent users and tracks as vectors learned from the listening matrix, so similar tastes sit close together. The exact production algorithm is not confirmed here.', scale: 'Trained offline on large clusters. Needs listening history, so it struggles with new tracks.' },
    { icon: '📖', n: 'Text and context model', what: 'Uses language processing on metadata and text written about music (blogs, playlists, descriptions).', why: 'Lets the system relate artists and songs even with little listening data.', build: 'Turn text into vectors, group tracks that are described in similar ways. Reported as a Discover Weekly ingredient.', scale: 'Refresh periodically.' },
    { icon: '🎼', n: 'Audio model', what: 'Analyses the raw audio of each track to produce a vector describing how it sounds.', why: 'It solves the **cold start**: a track nobody has played can still be placed near similar ones. Spotify engineer Sander Dieleman wrote in 2014 about using convolutional networks on audio for this.', build: 'Compute an embedding per track once, when it is added, and store it.', scale: 'One-off per track, so cost grows with the catalogue, not with listeners.' },
    { icon: '⚖️', n: 'Blender / ranker', what: 'Combines candidates from the different models and orders them for each user.', why: 'No single signal is best; blending adds diversity and robustness.', build: 'Generate candidates from each model, remove tracks the user already knows, apply business rules (variety, freshness), then rank. How Spotify blends is not published in detail, so this is a typical design.', scale: 'Runs offline in batches for everyone, optionally lighter online re-ranking.' },
    { icon: '🗃️', n: 'Playlist store', what: 'Holds each user’s precomputed list of recommended tracks.', why: 'Serving becomes a cheap read.', build: 'Key by user ID, value is the ordered list of track IDs plus a generation timestamp. Replace the whole list atomically on refresh.', scale: 'Small per user, huge in total. Cache hot users.' },
    { icon: '📡', n: 'Audio delivery (CDN / edge cache)', what: 'Serves audio files from locations near the listener.', why: 'It cuts latency and protects the origin. Spotify’s exact delivery stack is not described here; chunked delivery from caches is a standard technique.', build: 'Store audio in several bitrates, split into chunks, serve through caches with long lifetimes (audio files rarely change). Pre-fetch the next track.', scale: 'Popular tracks are cached at the edge; rare ones fall back to origin.' },
  ],
  concepts: [
    { t: 'Implicit vs explicit feedback', body: '**Explicit** feedback is a like or rating; it is rare. **Implicit** feedback is behaviour: plays, skips, repeats, saves. It is plentiful but noisy: a play can mean “background music”, a skip can mean “not now”. Weigh signals (a full listen counts more than a 5-second play).' },
    { t: 'Collaborative filtering', body: 'Recommend by similarity of **behaviour**, not content. If you and many others both play A and B, and they also play C, then C is a good candidate for you. It needs no knowledge of the music itself, but needs history.' },
    { t: 'Embeddings', body: 'An **embedding** is a list of numbers that places something (a track, a user) as a point in space. Similar things end up close together. Recommending becomes “find nearby points”. Distance can be measured with a dot product or cosine similarity.' },
    { t: 'The cold-start problem', body: 'A new track has no plays, so collaborative filtering cannot place it. Content-based signals (audio analysis and text) fill the gap until behaviour data arrives. New users have the same issue and need onboarding choices or defaults.' },
    { t: 'Offline vs online', body: '**Offline** work (training models, scoring candidates, building playlists) runs in batches and can be expensive. **Online** work (serving a list, light re-ranking) must be fast. Put as much as possible offline and keep serving a simple lookup.' },
    { t: 'Candidate generation then ranking', body: 'Scoring every item is impossible, so first **generate** a few hundred candidates cheaply from several sources, then **rank** only those with a more precise (and costlier) model.' },
    { t: 'Feedback loops and diversity', body: 'Recommending what is already popular makes it more popular, and narrows what people hear. Add deliberate variety and exploration, and measure more than clicks.' },
    { t: 'Adaptive streaming', body: 'Audio is stored in several qualities and cut into short chunks. The player downloads ahead and **picks the quality per chunk** from current network speed, so playback continues through a weak connection.' },
  ],
  code: [
    {
      title: 'Score and blend candidates (sketch)', lang: 'JavaScript',
      src: `const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);

function recommend(user, candidates, k = 30) {
  return candidates
    .filter((t) => !user.heard.has(t.id))                       // skip what they know
    .map((t) => ({
      id: t.id,
      score: 0.6 * dot(user.cfVec, t.cfVec)                     // behaviour signal
           + 0.2 * dot(user.textVec, t.textVec)                 // text / context signal
           + 0.2 * dot(user.audioVec, t.audioVec),              // audio signal (works for new tracks)
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}
// Weights here are invented for teaching. Real systems learn or tune them.`,
    },
    {
      title: 'Playback event (sketch)', lang: 'JSON',
      src: `{ "userId": "u42", "trackId": "t900", "event": "skip",
  "positionMs": 5200, "timestamp": "2025-01-01T10:15:00Z", "context": "playlist:weekly" }
// Used offline: skip at 5 s is a weak negative; a full listen is a strong positive.`,
    },
  ],
  build: [
    { h: 'Stream files from object storage', t: 'Store tracks, serve them through a CDN, and start with simple search and playlists.' },
    { h: 'Log events', t: 'Capture plays, skips and saves from the client into a durable pipeline.' },
    { h: 'Start with a simple recommender', t: 'Popularity and “people who played this also played” counts. Measure against it.' },
    { h: 'Add embeddings and offline training', t: 'Learn user and track vectors in batch. Precompute lists and store them per user.' },
    { h: 'Fix cold start', t: 'Add audio and text embeddings so new tracks and users get sensible results.' },
    { h: 'Blend, diversify and evaluate', t: 'Combine sources, add variety, and run experiments with real listeners before rolling out.' },
  ],
  mistakes: [
    '**Computing recommendations on every request.** Precompute and store.',
    '**Treating every play as a like.**',
    '**Ignoring cold start**, so new music is never discovered.',
    '**Only optimising clicks**, which narrows taste over time.',
    '**Training and serving on different feature definitions.**',
    '**Quoting user or track counts from old articles.**',
  ],
};
