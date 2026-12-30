/* Names of the Start Here lessons, so topic pages can link to them without loading the lesson text. A test keeps this in step. */
export const TOC = [
  { id: 'request-journey', icon: '🧭', short: 'A web request' },
  { id: 'http-apis', icon: '💬', short: 'HTTP and APIs' },
  { id: 'networks', icon: '🕸️', short: 'Networks' },
  { id: 'hardware', icon: '🖥️', short: 'CPU, memory, disk' },
  { id: 'operating-system', icon: '⚙️', short: 'The operating system' },
  { id: 'measuring', icon: '⏱️', short: 'Latency and throughput' },
  { id: 'concurrency', icon: '🧵', short: 'Doing many things' },
  { id: 'data-structures', icon: '🗃️', short: 'Lists, maps, trees' },
  { id: 'big-o', icon: '📈', short: 'Big-O' },
  { id: 'hashing', icon: '#️⃣', short: 'Hashing' },
  { id: 'databases', icon: '🗄️', short: 'Databases' },
  { id: 'transactions', icon: '🔁', short: 'Transactions' },
  { id: 'state', icon: '🧠', short: 'State and caching' },
  { id: 'scaling', icon: '📶', short: 'Growing a system' },
  { id: 'distributed', icon: '🕸️', short: 'Things fail halfway' },
  { id: 'cloud', icon: '☁️', short: 'Cloud and containers' },
  { id: 'code-design', icon: '🧱', short: 'Classes and interfaces' },
  { id: 'layers', icon: '🏛️', short: 'Architecture words' },
  { id: 'encryption', icon: '🔑', short: 'Keys and identity' },
];
export const TOC_BY_ID = Object.fromEntries(TOC.map((l) => [l.id, l]));
