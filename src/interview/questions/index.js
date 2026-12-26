import { CORE } from './core.js';
import { SOCIAL } from './social.js';
import { FILES } from './files.js';
import { MONEY } from './money.js';
import { GEO } from './geo.js';
import { DATA } from './data.js';
import { INFRA } from './infra.js';
import { COMMS } from './comms.js';
import { SEARCH } from './search.js';
import { AIQ } from './ai.js';

export { show } from './helpers.js';

export const QCATS = {
  core: { id: 'core', label: 'Classics', icon: '🎯', color: '#f5c542', blurb: 'Asked most often. Start here.' },
  social: { id: 'social', label: 'Social', icon: '👥', color: '#4cc9f0', blurb: 'Feeds, votes, connections, chat rooms.' },
  files: { id: 'files', label: 'Files & collaboration', icon: '📁', color: '#3ddc84', blurb: 'Store, sync and edit together.' },
  money: { id: 'money', label: 'Money & booking', icon: '💰', color: '#ff7a59', blurb: 'Where correct beats fast.' },
  geo: { id: 'geo', label: 'Places', icon: '🗺️', color: '#2dd4bf', blurb: 'Maps, distance and moving things.' },
  data: { id: 'data', label: 'Counting & analytics', icon: '📊', color: '#7aa2ff', blurb: 'Millions of events, a few numbers.' },
  infra: { id: 'infra', label: 'Infrastructure', icon: '⚙️', color: '#b57bff', blurb: 'The systems other systems stand on.' },
  comms: { id: 'comms', label: 'Communication & games', icon: '📞', color: '#ff6fae', blurb: 'Video, mail, calendars, turns.' },
  search: { id: 'search', label: 'Search & content', icon: '🔎', color: '#ffa94d', blurb: 'Find it, group it, recommend it.' },
  ai: { id: 'ai', label: 'AI products', icon: '🤖', color: '#c4f042', blurb: 'The newest kind of question.' },
};

export const QUESTIONS = Object.keys(QCATS).flatMap((c) => [...CORE, ...SOCIAL, ...FILES, ...MONEY, ...GEO, ...DATA, ...INFRA, ...COMMS, ...SEARCH, ...AIQ].filter((q) => q.cat === c)).map((q, i) => ({ ...q, n: i + 1 }));
export const Q_BY_ID = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));
