/* One place that knows what is done. Quizzes write `scalelab.<section>.done`; manual ticks live in `scalelab.plan.ticks`. */
const QUIZZED = ['frontend', 'playbook', 'aws', 'security'];
const read = (key) => { try { const v = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };

export const quizDone = () => new Set(QUIZZED.flatMap((ep) => read(`scalelab.${ep}.done`).map((id) => `${ep}/${id}`)));
export const readTicks = () => read('scalelab.plan.ticks');
export const saveTicks = (v) => { try { localStorage.setItem('scalelab.plan.ticks', JSON.stringify(v)); } catch { /* ignore */ } };
