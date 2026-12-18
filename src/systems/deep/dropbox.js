export default {
  reqs: {
    fn: [
      '**Sync files** across a user’s devices automatically.',
      '**Share** folders and files with others.',
      '**Keep version history** and allow restore after deletion.',
      '**Work offline** and reconcile on reconnect.',
    ],
    nfn: [
      '**Never lose data**: durability matters more than speed.',
      '**Save bandwidth**: transfer only what changed.',
      '**Save storage**: do not store identical data twice.',
      '**Scale to huge total storage** at sensible cost.',
    ],
    est: {
      title: 'Why block-level sync pays off (worked example)',
      note: 'All numbers are invented for practice. They are not Dropbox figures.',
      rows: [
        ['A document', '100 MB', 'Assumption.'],
        ['Block size', '4 MB', 'The published maximum block size. Dropbox’s post says blocks are up to 4 MB.'],
        ['Blocks in the file', '100 ÷ 4 = 25', 'Each has its own hash.'],
        ['You edit a few lines', '1 block changes', 'The others still match their hashes.'],
        ['Upload with whole-file sync', '100 MB', 'Every save re-sends everything.'],
        ['Upload with block sync', '≈ 4 MB', '25× less in this example.'],
      ],
    },
  },
  components: [
    { icon: '🖥️', n: 'Desktop client and sync engine', what: 'Watches a local folder, notices changes and keeps it in step with the server.', why: 'The client does the heavy lifting (splitting and hashing), which saves server work and bandwidth.', build: 'Use the operating system’s file-change notifications, then **re-check** by comparing against a local database of known files. Queue changes, upload, and apply remote changes.', scale: 'Be gentle on the user’s machine: throttle CPU, disk and network.' },
    { icon: '✂️', n: 'Chunker and hasher', what: 'Splits a file into blocks and computes a hash of each block’s contents.', why: 'Hashes identify blocks, so the system can tell which already exist.', build: 'Split into blocks of at most 4 MB and compute SHA-256 of each. Dropbox’s post says a block’s key is, for most uses, its SHA-256 hash.', scale: 'Hash in a background thread. For large files stream them, never load all into memory.' },
    { icon: '🗂️', n: 'Metadata service', what: 'Records the namespace: folders, file names and, for each file version, the ordered list of block hashes.', why: 'A file is just metadata that points to blocks. This is what makes editing and sharing cheap.', build: 'Store `(file, version) → [hash1, hash2, …]` in a transactional database. Commit a new version atomically **only after** all its blocks exist.', scale: 'Shard by account or namespace. This layer sees far more requests than the block store, so keep it fast.' },
    { icon: '🧱', n: 'Block server', what: 'Receives blocks from clients and serves them back.', why: 'It is the front door to the byte store.', build: 'Accept a block, verify its hash matches its contents, store it if absent, and return success. Skip blocks that already exist.', scale: 'Stateless and horizontally scalable. Bytes are the heavy traffic, so keep them off the metadata path.' },
    { icon: '🔍', n: 'Missing-block check', what: 'The client asks “which of these hashes do you not have?” before uploading.', why: 'This is what makes deduplication and resumable uploads work.', build: 'Send the list of hashes, get back the subset that is missing, upload only those. This handshake is simplified in the animation.', scale: 'Batch many hashes per request.' },
    { icon: '🧊', n: 'Magic Pocket (block store)', what: 'Dropbox’s own storage system for the encrypted blocks.', why: 'The post says blocks are immutable, grouped into 1 GB buckets, stored replicated and later erasure coded.', build: 'Because blocks never change, replication and repair are simple: copy or rebuild whole buckets. Read the post for the real design.', scale: 'Erasure coding cuts storage overhead compared with keeping several full copies.' },
    { icon: '🔔', n: 'Change notification', what: 'Tells your other devices that something changed so they fetch it.', why: 'Without it, devices would have to poll constantly.', build: 'A common pattern: each client keeps a long-lived request or connection open and is told “namespace X changed”, then asks the metadata service what is new. The exact mechanism is simplified here.', scale: 'Many idle connections, each very light.' },
  ],
  concepts: [
    { t: 'Content-addressed storage', body: 'A block’s **name is the hash of its contents**. Same bytes, same name. That gives you two things for free: **deduplication** (identical blocks are stored once, even across different files or users) and **integrity checking** (re-hash and compare to detect corruption).' },
    { t: 'Chunking', body: 'Splitting files into blocks lets you send only changed parts. Fixed-size blocks are simple but an insertion near the start shifts every later block. **Content-defined chunking** picks boundaries from the data itself so an insertion only changes nearby blocks. Dropbox’s post describes up-to-4 MB blocks; treat any further chunking strategy as something to research before claiming.' },
    { t: 'Metadata vs data', body: 'Separate the small, frequently-changing, transactional **metadata** from the huge, rarely-changing **bytes**. They need different databases, different scaling and different safety rules.' },
    { t: 'Immutability', body: 'If stored data never changes, you never need locks to update it, caching is trivial and replication is just copying. “Editing” means writing new blocks and a new metadata version.' },
    { t: 'Replication vs erasure coding', body: '**Replication** keeps full extra copies (3 copies = 3× storage). **Erasure coding** splits data into pieces plus a few parity pieces so any missing piece can be rebuilt, tolerating failures with far less overhead, at the cost of more CPU and slower repair. The post says new data is replicated first, then erasure coded.' },
    { t: 'Atomic commit of a version', body: 'Upload blocks first, then commit the metadata in one transaction. If the commit never happens, the blocks are harmless orphans to clean up. Readers never see a file whose blocks are missing.' },
    { t: 'Conflicts', body: 'If two devices edit the same file offline, last-writer-wins would lose work. A safe pattern is to keep both and create a **conflicted copy** for the user to merge.' },
    { t: 'Safe deletion with shared blocks', body: 'Many files can point to one block, so you cannot delete a block when one file is deleted. Track references (or run a periodic garbage collection) and delete only unreferenced blocks, with a delay for safety.' },
  ],
  code: [
    {
      title: 'Split, hash and upload only what is missing (sketch)', lang: 'JavaScript',
      src: `import { createHash } from 'node:crypto';

const BLOCK = 4 * 1024 * 1024;   // 4 MB

function* blocks(buf) {
  for (let i = 0; i < buf.length; i += BLOCK) {
    const data = buf.subarray(i, i + BLOCK);
    yield { hash: createHash('sha256').update(data).digest('hex'), data };
  }
}

async function syncFile(path, buf) {
  const all = [...blocks(buf)];
  const missing = await api.missingBlocks(all.map((b) => b.hash));   // ask first
  for (const b of all) if (missing.includes(b.hash)) await api.putBlock(b.hash, b.data);
  await api.commitFile(path, all.map((b) => b.hash));                // metadata commit last
}`,
    },
    {
      title: 'Metadata shape (sketch)', lang: 'SQL',
      src: `-- small, transactional
CREATE TABLE file_versions (
  file_id   BIGINT,
  version   INT,
  blocks    TEXT[],         -- ordered list of block hashes
  size      BIGINT,
  PRIMARY KEY (file_id, version)
);

-- huge, immutable, keyed by content hash
-- block_store: hash -> bytes (never updated, only written once)`,
    },
  ],
  build: [
    { h: 'Whole-file upload to object storage', t: 'Start simple: upload files, keep metadata in a database. This is your baseline.' },
    { h: 'Introduce blocks and hashes', t: 'Split files into fixed-size blocks, store by hash, keep the ordered list in metadata.' },
    { h: 'Add the missing-block handshake', t: 'Upload only what the server lacks. You now get deduplication and resumable uploads.' },
    { h: 'Add change notification and conflict handling', t: 'Push “something changed” to devices. Keep conflicted copies instead of overwriting.' },
    { h: 'Add versions and safe deletion', t: 'Keep old versions, track references, garbage-collect blocks later.' },
    { h: 'Optimise storage', t: 'Replicate new data, then erasure code older data. Consider smarter chunking after measuring.' },
  ],
  mistakes: [
    '**Committing metadata before the blocks exist.** Readers see a file that cannot be downloaded.',
    '**Trusting the client’s hash.** Re-hash on the server before storing.',
    '**Deleting a block when one file is deleted** while others still use it.',
    '**Treating many small files like one big file.** Per-file overhead dominates: batch operations.',
    '**Last-writer-wins on offline edits.** It silently destroys work.',
    '**Loading whole files into memory** while hashing.',
  ],
};
