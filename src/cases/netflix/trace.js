// Request journeys drawn over the Netflix simulator diagram.
// `src` keys point into study.js. nodes and edges are ids from components/Diagram.jsx.
export const TRACES = {
  play: {
    label: '▶️ Press play',
    steps: [
      { nodes: ['cdn', 'api'], edges: [], level: 'documented', src: ['ocOverview'], title: 'Before you arrive', text: 'Appliances have been reporting their health, the network routes they know and the files they hold to the control plane in AWS.' },
      { nodes: ['users', 'lb', 'api'], edges: ['e-users-lb', 'e-lb-api'], level: 'documented', src: ['ocOverview'], title: 'Ask to play', text: 'The app sends a small request to services in AWS: this profile wants this title.' },
      { nodes: ['api', 'cache', 'db'], edges: ['e-api-cache', 'e-cache-db'], level: 'documented', src: ['ocOverview'], title: 'Check and choose files', text: 'Services check authorisation and licensing, then work out which files suit this device and network.' },
      { nodes: ['api', 'lb', 'users'], edges: ['e-lb-api', 'e-users-lb'], level: 'documented', src: ['ocOverview'], title: 'Pick appliances, return URLs', text: 'The steering service chooses appliances by file availability, health and network proximity, and hands their URLs back to the app.' },
      { nodes: ['users', 'cdn'], edges: ['e-users-cdn'], level: 'documented', src: ['ocOverview', 'oca'], title: 'Stream from nearby', text: 'The device fetches the video over HTTPS from the appliance. The large part of the journey never touches AWS.' },
    ],
  },
  home: {
    label: '🏠 Open the app',
    steps: [
      { nodes: ['users', 'lb', 'api'], edges: ['e-users-lb', 'e-lb-api'], level: 'general', title: 'Request the home screen', text: 'A gateway routes the call to the services that assemble the page.' },
      { nodes: ['api', 'cache'], edges: ['e-api-cache'], level: 'general', title: 'Read precomputed rows', text: 'Rows and artwork references are read from memory. This is why the screen can appear quickly.' },
      { nodes: ['cache', 'db'], edges: ['e-cache-db'], level: 'general', title: 'Fill the gaps from the database', text: 'Only misses reach durable storage. If a personalised part fails, show a default row instead of an error.' },
      { nodes: ['users', 'cdn'], edges: ['e-users-cdn'], level: 'general', title: 'Load the pictures', text: 'Images are large and shared by many viewers, so they are served from caches close to the device.' },
    ],
  },
  resume: {
    label: '🔖 Remember my place',
    steps: [
      { nodes: ['users', 'lb', 'api'], edges: ['e-users-lb', 'e-lb-api'], level: 'documented', src: ['viewing'], title: 'The player reports progress', text: 'Events reach the playback API while you watch.' },
      { nodes: ['api'], edges: [], level: 'documented', src: ['viewing'], title: 'Queue it and answer at once', text: 'The event goes into a durable Kafka queue (not drawn) and is acknowledged immediately. The player never waits for the database.' },
      { nodes: ['api', 'cache', 'db'], edges: ['e-api-cache', 'e-cache-db'], level: 'documented', src: ['viewing'], title: 'Processors write it down', text: 'Consumers read the queue and update viewing history in Cassandra, with EVCache for quick lookups.' },
      { nodes: ['users', 'api', 'cache'], edges: ['e-users-lb', 'e-api-cache'], level: 'general', title: 'Resume on another device', text: 'The next screen reads your position from cache, or from the database on a miss.' },
    ],
  },
  fill: {
    label: '🌙 Fill overnight',
    steps: [
      { nodes: ['origin', 'api'], edges: [], level: 'documented', src: ['ocOverview'], title: 'Predict what will be watched', text: 'The control plane uses popularity algorithms to decide which files each site should hold.' },
      { nodes: ['origin', 'cdn'], edges: ['e-cdn-origin'], level: 'documented', src: ['ocOverview', 'oca'], title: 'Copy during quiet hours', text: 'Most updates are downloaded in configured off-peak windows, when links are idle.' },
      { nodes: ['cdn'], edges: [], level: 'documented', src: ['ocOverview'], title: 'Share between appliances', text: 'Appliances can also download from each other, which saves long-distance capacity.' },
    ],
  },
};
