import { SqlXray } from './SqlXray.jsx';
import { KeyExchange } from './KeyExchange.jsx';
import { Avalanche } from './Avalanche.jsx';
import { CrackRace } from './CrackRace.jsx';
import { BlastRadius, SupplyChain } from './Spread.jsx';
import { FloodSim } from './Flood.jsx';

/** Extra "look inside" simulations, for lessons where boxes and arrows are not enough. */
export const SIMS = {
  'sql-injection': { title: 'the moment text becomes code', lead: 'Watch the query as the database sees it, one typed letter at a time.', Sim: SqlXray },
  'https-tls': { title: 'agreeing on a secret in public', lead: 'How can two strangers share a key while someone listens to every word? Think of mixing paint.', Sim: KeyExchange },
  'hashing-encryption': { title: 'one letter, a whole new hash', lead: 'Each light is one bit of a real SHA-256 hash. The orange ones just changed.', Sim: Avalanche },
  'password-hashing': { title: 'the cracking race', lead: 'The same stolen password, stored in four ways. Which one opens first?', Sim: CrackRace },
  'iam-least-privilege': { title: 'how far does one break-in go?', lead: 'Take over the least important service in the company and see what falls with it.', Sim: BlastRadius },
  'rate-limiting-ddos': { title: 'a live flood', lead: 'Start an attack, then try to keep the blue dots flowing.', Sim: FloodSim },
  'dependency-scanning': { title: 'one poisoned package', lead: 'Poison a package and follow it up the chain to your app.', Sim: SupplyChain },
};
