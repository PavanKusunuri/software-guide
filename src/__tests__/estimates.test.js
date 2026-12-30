import { describe, it, expect } from 'vitest';
import { BY_ID } from '../problems/content.js';

// The capacity rows are teaching numbers typed by hand, so redo the arithmetic here:
// each expected value is computed from the assumptions written next to the row.
const UNIT = { K: 1e3, M: 1e6, B: 1e9 };
const cell = (id, quantity) => {
  const row = BY_ID[id]?.estimate.rows.find((r) => r[0] === quantity);
  if (!row) throw new Error(`${id}: no estimate row "${quantity}"`);
  return row[1];
};
// "~500M/day, ~5.8K/s avg" -> [500e6, 5800]. Units such as GB or PB stay in that unit.
const numbers = (text) => [...text.replaceAll(',', '').matchAll(/(\d+(?:\.\d+)?)\s?([KMB](?![A-Za-z]))?/g)].map((m) => Number(m[1]) * (UNIT[m[2]] || 1));
const check = (id, quantity, ...expected) => {
  const got = numbers(cell(id, quantity));
  expected.forEach((want, i) => expect(Math.abs(got[i] - want) / want, `${id} "${quantity}": ${got[i]} is not close to ${want}`).toBeLessThan(0.1));
};

const DAY = 86_400;

describe('capacity estimates', () => {
  it('URL shortener cache', () => check('url-shortener', 'Hot cache size', (4000 * DAY * 0.2 * 500) / 1e9));
  it('typeahead requests', () => check('typeahead', 'Typeahead requests', 10e6 * 10 * 5, (10e6 * 10 * 5) / DAY, ((10e6 * 10 * 5) / DAY) * 3));
  it('news feed cache', () => check('news-feed', 'Feed cache per user', (800 * 8) / 1000));
  it('video streaming control plane', () => check('video-streaming', 'Control-plane load', (30e6 * 120) / 3600));
  it('video sharing storage', () => check('video-sharing', 'New storage per day', (500 * 60 * 24 * 3) / 1e6, (500 * 60 * 24 * 3 * 3) / 1e6));
  it('ride hailing active trips fit the drivers online', () => expect(numbers(cell('ride-hailing', 'Active trips at peak'))[0]).toBeLessThanOrEqual(1e6));
  it('hotel reservations', () => {
    check('hotel-reservation', 'Booking TPS', 250e3 / DAY, (250e3 / DAY) * 5);
    check('hotel-reservation', 'Search QPS', (100 * 250e3) / DAY, (100 * 250e3 * 5) / DAY);
    check('hotel-reservation', 'Inventory rows', 5000 * 20 * 365);
    check('hotel-reservation', 'Storage', (5000 * 20 * 365 * 100 + 250e3 * 365 * 500) / 1e9);
    expect((250e3 * 3) / 1e6).toBeLessThan(1); // room-nights sold per night must fit in 1M rooms
  });
  it('food delivery tracking reads', () => check('food-delivery', 'Tracking reads', (210 * 1800) / 4));
  it('API gateway log volume', () => check('api-gateway-design', 'Access logs', (100e3 * DAY * 500) / 1e12));
});
