import { PART1 } from './part1.js';
import { PART2 } from './part2.js';
import { PART3 } from './part3.js';

export const FE_CATS = {
  react: { id: 'react', label: 'React performance', icon: '⚛️', color: '#4cc9f0', blurb: 'Render less, render later, and know why something rendered at all.' },
  browser: { id: 'browser', label: 'Browser & loading', icon: '🌐', color: '#3ddc84', blurb: 'Network, memory, the main thread and the rendering pipeline.' },
  delivery: { id: 'delivery', label: 'Change & delivery', icon: '🚢', color: '#b57bff', blurb: 'Upgrade, migrate and experiment without hurting users.' },
  production: { id: 'production', label: 'Production & security', icon: '🛡️', color: '#ff7a59', blurb: 'Keep the live app safe, visible and working on its worst day.' },
};

export const FE_QUESTIONS = [...PART1, ...PART2, ...PART3];
