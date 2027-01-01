import { describe, it, expect } from 'vitest';
import * as waSim from '../whatsapp/sim.js';
import * as ppSim from '../phonepe/sim.js';
import * as wa from '../whatsapp/chapters.js';
import * as pp from '../phonepe/chapters.js';
import * as waData from '../whatsapp/data.js';
import * as ppData from '../phonepe/data.js';

const APPS = [['WhatsApp', waSim, wa, waData], ['PhonePe', ppSim, pp, ppData]];
const CHAPTERS = ['PROBLEM', 'STORY', 'CHOICES', 'DATA', 'INFRA', 'FAILURE', 'COST', 'DESIGN'];

/* every `src`, `level` and `run` anywhere inside a chapter */
function collect(node, key, out = []) {
  if (Array.isArray(node)) node.forEach((x) => collect(x, key, out));
  else if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      if (k === key) out.push(...[].concat(v));
      collect(v, key, out);
    }
  }
  return out;
}

describe.each(APPS)('%s chapters', (_name, sim, chapters, data) => {
  const all = CHAPTERS.map((k) => chapters[k]);
  const run = (set) => sim.simulate({ ...sim.DEFAULT_CONFIG, ...set }, 1);

  it('cites only sources that exist', () => {
    const keys = collect(all, 'src');
    expect(keys.length).toBeGreaterThan(20);
    expect(keys.filter((k) => !data.SRC[k]?.url)).toEqual([]);
  });

  it('uses only known evidence labels', () => {
    expect(collect(all, 'level').filter((l) => !data.EVIDENCE[l])).toEqual([]);
  });

  it('loads only scenarios that exist', () => {
    expect(collect(all, 'run').filter((k) => !chapters.SCENARIOS[k])).toEqual([]);
  });

  it('starts from a healthy fleet', () => {
    expect(run(chapters.SCENARIOS.healthy.set).status).toBe('smooth');
  });

  it.each(chapters.FAILURE.drills.map((d) => [d.title, d]))('drill "%s" hurts, and its fix helps', (_title, drill) => {
    const scene = chapters.SCENARIOS[drill.run].set;
    const broken = run(scene);
    const fixed = run({ ...scene, ...drill.fix.set });
    expect(broken.status).not.toBe('smooth');
    // 'contained' means a sick bank is being refused on purpose while everyone else is served
    expect(['smooth', 'contained']).toContain(fixed.status);
  });
});
