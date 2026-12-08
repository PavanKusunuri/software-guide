// Teaching model of a WhatsApp-style messaging backend.
// What is DOCUMENTED about the architecture lives in data.js (with sources).
// The NUMBERS below are mostly teaching assumptions — see ASSUMPTIONS in data.js
// for which constant is reported vs assumed. Do not read them as WhatsApp's real capacity.

export const CAP = {
  conns: 1_000_000, // connections per chat server (reported: ~1M in production per the 2014 talk summary; 2M reached in 2012)
  chatOps: 50_000, // assumed: message operations/s per chat server (inbound + outbound)
  offline: 100_000, // assumed: offline-queue writes/s per node
  push: 50_000, // assumed: push notifications/s per gateway node
  keys: 20_000, // assumed: prekey-bundle fetches/s per key server
  blob: 20, // assumed: Gbps per blob-store node
  relay: 10, // assumed: Gbps per call-relay node
};

export const LIMITS = {
  users: [10_000, 100_000_000],
  chat: [1, 1000],
  offline: [1, 200],
  push: [1, 200],
  keys: [1, 100],
  blob: [1, 500],
  relay: [1, 200],
};

export const DEFAULT_CONFIG = {
  users: 100_000, // concurrently connected users
  mpm: 2, // messages each connected user sends per minute
  groupShare: 30, // % of messages sent in groups
  groupSize: 30, // members per group
  devices: 1, // devices per user (1 = phone only)
  offlinePct: 10, // % of deliveries whose recipient is offline
  mediaPct: 15, // % of messages that carry media
  callPct: 2, // % of connected users in a call
  chat: 1,
  offline: 1,
  push: 1,
  keys: 1,
  blob: 1,
  relay: 1,
};

const NEW_SESSION_SHARE = 0.002; // assumed: fraction of messages that start a brand-new encrypted session
const MEDIA_BITS = 300 * 1024 * 8; // assumed: 300 KB average attachment
const AUTO_DL = 0.5; // assumed: share of recipients that download the media
const CALL_GBPS = 0.0001; // assumed: 0.1 Mbps per caller through the relay

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function lat(base, u) {
  const q = base / (1 - Math.min(u, 0.96));
  return Math.min(3000, u > 1 ? q * (1 + (u - 1) * 3) : q);
}

export function simulate(cfg, jitter = 1) {
  const U = cfg.users * jitter;
  const S = (U * cfg.mpm) / 60; // messages sent per second
  const g = cfg.groupShare / 100;
  const N = cfg.groupSize;
  const D = cfg.devices;
  const p = cfg.offlinePct / 100;

  // Multi-device uses client-side fan-out for 1:1 chats (one ciphertext per recipient device
  // plus one per sender's other devices). Groups use one Sender-Key ciphertext that the SERVER fans out.
  const oneToOne = 2 * D - 1;
  const inboundPerMsg = (1 - g) * oneToOne + g;
  const outboundPerMsg = (1 - g) * oneToOne + g * ((N - 1) * D + (D - 1));
  const inbound = S * inboundPerMsg;
  const outbound = S * outboundPerMsg;

  // ---- chat servers: bound by live connections AND by message operations
  const connCap = cfg.chat * CAP.conns;
  const connPass = Math.min(1, connCap / Math.max(U, 1));
  const opsLoad = inbound + outbound;
  const opsCap = cfg.chat * CAP.chatOps;
  const opsPass = Math.min(1, opsCap / Math.max(opsLoad, 1));
  const connU = U / connCap;
  const opsU = opsLoad / opsCap;
  const chatU = Math.max(connU, opsU);

  const delivered = outbound * connPass * opsPass;
  const online = delivered * (1 - p);
  const toOffline = delivered * p;

  // ---- offline store
  const offCap = cfg.offline * CAP.offline;
  const offU = toOffline / offCap;
  const offPass = Math.min(1, offCap / Math.max(toOffline, 1));
  const queued = toOffline * offPass;

  // ---- push gateways (one wake-up per queued message — simplified)
  const pushCap = cfg.push * CAP.push;
  const pushU = queued / pushCap;
  const pushPass = Math.min(1, pushCap / Math.max(queued, 1));

  // ---- key server (prekey bundles for new sessions)
  const keyLoad = S * NEW_SESSION_SHARE * Math.max(1, D);
  const keyCap = cfg.keys * CAP.keys;
  const keyU = keyLoad / keyCap;
  const keyPass = Math.min(1, keyCap / Math.max(keyLoad, 1));

  // ---- media (blob store): one encrypted upload, many downloads
  const mediaMsgs = S * (cfg.mediaPct / 100);
  const recipientsPerMedia = (1 - g) * D + g * (N - 1) * D;
  const upGbps = (mediaMsgs * MEDIA_BITS) / 1e9;
  const downGbps = (mediaMsgs * recipientsPerMedia * AUTO_DL * MEDIA_BITS) / 1e9;
  const blobLoad = upGbps + downGbps;
  const blobCap = cfg.blob * CAP.blob;
  const blobU = blobLoad / blobCap;
  const blobPass = Math.min(1, blobCap / Math.max(blobLoad, 0.0001));

  // ---- calls (worst case: everything via relay)
  const callers = U * (cfg.callPct / 100);
  const relayLoad = callers * CALL_GBPS;
  const relayCap = cfg.relay * CAP.relay;
  const relayU = relayLoad / relayCap;
  const relayPass = Math.min(1, relayCap / Math.max(relayLoad, 0.0001));

  const success = connPass * opsPass * (1 - p + p * offPass);
  const latency = lat(15, chatU) + p * lat(6, offU);

  const worst = Math.min(success, pushPass, blobPass, relayPass, keyPass);
  let status = 'smooth';
  if (worst < 0.9) status = 'down';
  else if (worst < 0.99 || latency > 400) status = 'buffering';

  const util = { chat: chatU, offline: offU, push: pushU, keys: keyU, blob: blobU, relay: relayU };
  const totalServers = cfg.chat + cfg.offline + cfg.push + cfg.keys + cfg.blob + cfg.relay;

  return {
    users: U, S, inbound, outbound, opsLoad, connU, opsU, delivered, online, toOffline, queued,
    keyLoad, upGbps, downGbps, blobLoad, callers, relayLoad,
    amplification: outboundPerMsg,
    success, latency, status, util, totalServers,
    passes: { success, push: pushPass, blob: blobPass, relay: relayPass, keys: keyPass },
    drops: {
      send: 1 - Math.min(connPass, opsPass),
      deliver: 1 - connPass * opsPass,
      offline: 1 - offPass,
      push: 1 - pushPass,
      keys: 1 - keyPass,
      blob: 1 - blobPass,
      relay: 1 - relayPass,
    },
    bottleneck: findBottleneck(cfg, util, { connU, opsU, U, opsLoad, toOffline, queued, keyLoad, blobLoad, relayLoad, g }),
  };
}

function findBottleneck(cfg, util, x) {
  const [id, u] = Object.entries(util).sort((a, b) => b[1] - a[1])[0];
  if (u < 0.85) return null;
  const need = (load, per, t = 0.6) => Math.ceil(load / (per * t));
  const fix = (key, v) => ({ key, value: clamp(v, ...LIMITS[key]) });
  switch (id) {
    case 'chat': {
      const byConn = x.connU >= x.opsU;
      return {
        id,
        text: byConn
          ? 'Chat servers are running out of live connections. Every online user holds a persistent connection, so add servers.'
          : x.g > 0.2
            ? 'Message operations are saturated. Group fan-out multiplies every send into many deliveries — add chat servers, or shrink group size / device count.'
            : 'Message operations are saturated. Add chat servers.',
        fix: fix('chat', Math.max(need(x.U, CAP.conns, 0.8), need(x.opsLoad, CAP.chatOps))),
      };
    }
    case 'offline':
      return { id, text: 'The offline queue cannot absorb messages for disconnected phones fast enough. Add store nodes.', fix: fix('offline', need(x.toOffline, CAP.offline)) };
    case 'push':
      return { id, text: 'Push gateways are saturated, so sleeping phones are not woken promptly. Add gateways.', fix: fix('push', need(x.queued, CAP.push)) };
    case 'keys':
      return { id, text: 'Prekey fetches for new chats are piling up. Add key servers.', fix: fix('keys', need(x.keyLoad, CAP.keys)) };
    case 'blob':
      return { id, text: 'Encrypted media uploads and downloads exceed blob-store bandwidth. Add storage nodes.', fix: fix('blob', need(x.blobLoad, CAP.blob)) };
    default:
      return { id: 'relay', text: 'Call relays are out of bandwidth, so calls will stutter. Add relays.', fix: fix('relay', need(x.relayLoad, CAP.relay)) };
  }
}

export const MISSIONS = [
  { id: 'w1', title: 'Quiet launch', text: 'Keep 5M connected users messaging smoothly.', set: { users: 5_000_000 } },
  { id: 'w2', title: 'Group-chat storm', text: '1M users, 80% group traffic, 256-member groups.', set: { users: 1_000_000, groupShare: 80, groupSize: 256 } },
  { id: 'w3', title: 'Big event night', text: '20M users, 3 msgs/min each, 2 devices per user.', set: { users: 20_000_000, mpm: 3, devices: 2, groupShare: 30, groupSize: 30 } },
];

export const PRESETS = [
  { label: 'Normal evening', set: { users: 5_000_000, mpm: 2, groupShare: 30, groupSize: 30, devices: 1, offlinePct: 10 } },
  { label: 'Big event', set: { users: 20_000_000, mpm: 3, groupShare: 30, groupSize: 30, devices: 2, offlinePct: 15 } },
  { label: 'Group-heavy', set: { users: 5_000_000, groupShare: 80, groupSize: 256 } },
];
