// Parts of the real system that the simulator's seven boxes leave out. `src` keys point into study.js.
export const PARTS = [
  {
    icon: '📱', title: 'The player', real: 'TVs, phones, browsers, consoles',
    what: 'Asks to play a title, fetches the video in pieces and adjusts quality as the connection changes.',
    level: 'documented', src: ['speeds', 'usage'],
    how: 'Netflix recommends 3 Mbps or higher for 720p, 5 Mbps for 1080p and 15 Mbps for 4K. Its “Auto” data setting adjusts quality to the current connection, and you can cap it: from about 0.3 GB an hour up to 7 GB an hour for 4K.',
    trade: 'Dropping quality keeps playback going, but viewers notice.',
  },
  {
    icon: '🚪', title: 'API gateway', real: 'Zuul (open source)',
    what: 'One front door for every device. It decides which service should handle each request.',
    level: 'documented', src: ['zuul', 'failover'],
    how: 'Netflix describes Zuul as an application gateway for dynamic routing, monitoring, resiliency and security. During a region failover it can proxy requests to healthy regions before DNS is switched.',
    trade: 'Every request passes through it, so a bad change here is felt everywhere.',
  },
  {
    icon: '📇', title: 'Service discovery', real: 'Eureka (open source)',
    what: 'A live phone book: which instances of each service exist right now.',
    level: 'documented', src: ['eureka'],
    how: 'Eureka is a registry used in the AWS cloud for discovery, load balancing and failover of middle-tier servers.',
    trade: 'The registry can be slightly out of date, so callers must cope with a dead address.',
  },
  {
    icon: '🪂', title: 'Fallbacks', real: 'Designed per service; Hystrix historically',
    what: 'A poorer but working answer when something a page depends on is slow or broken.',
    level: 'documented', src: ['chaos', 'hystrix'],
    how: 'If the bookmark service fails, playback can start from the beginning. If personalised lists fail, a sensible default is shown. Hystrix, Netflix’s library for isolating failing dependencies, is now in maintenance mode.',
    trade: 'Fallbacks that are never exercised tend not to work when needed.',
  },
  {
    icon: '🧠', title: 'Recommendations', real: 'Personalised rows and ranking',
    what: 'Chooses which rows you see, which titles are in each and in what order.',
    level: 'documented', src: ['recs'],
    how: 'Netflix says it uses your interactions, members with similar tastes and information about titles, plus time of day, language, device and how long you watched. It says age and gender are not used.',
    trade: 'Lists computed ahead of time lag behind what you just watched.',
  },
  {
    icon: '🧭', title: 'Playback steering', real: 'Open Connect control plane in AWS',
    what: 'Decides which video files a device needs and which servers it should fetch them from.',
    level: 'documented', src: ['ocOverview'],
    how: 'Appliances report their health, learned network routes and stored files. On play, services check authorisation and licensing, pick the files for that device and network, then steering chooses appliances and returns their URLs.',
    trade: 'If the control plane is unavailable, new playbacks cannot start.',
  },
  {
    icon: '🎬', title: 'Encoding platform', real: 'Cosmos',
    what: 'Runs the work of turning one studio master into the many formats and bitrates devices need.',
    level: 'reported', src: ['cosmos'],
    how: 'A 2022 article describes Cosmos as a platform for media microservices driven by workflows, replacing an older single system called Reloaded.',
    trade: 'Many small services and workflows are more to operate than one program.',
  },
];

export const ENDPOINTS = [
  ['GET', '/home', 'Personalised rows. Must have a default to fall back to.'],
  ['GET', '/search?q=', 'Ranked titles.'],
  ['POST', '/playback/{titleId}', 'Check the licence, choose files, return ranked appliance URLs.'],
  ['GET', '{appliance}/{file} (Range)', 'Video bytes over HTTPS, answered by an appliance.'],
  ['POST', '/playback-events', 'Position and heartbeats. Queue it and acknowledge at once.'],
];

export const SCHEMA = `-- A teaching schema in Cassandra style, not Netflix's.
CREATE TABLE viewing_live (          -- recent entries, read on every resume
  profile_id uuid, title_id bigint,
  position_sec int, watched_at timestamp,
  PRIMARY KEY (profile_id, title_id)
);

CREATE TABLE viewing_packed (        -- older history, compressed in chunks
  profile_id uuid, chunk int,
  entries blob,
  PRIMARY KEY (profile_id, chunk)
);

CREATE TABLE title_file (            -- which encodes exist for a title
  title_id bigint, codec text, height int, bitrate_kbps int,
  path text,
  PRIMARY KEY (title_id, codec, height, bitrate_kbps)
);`;
