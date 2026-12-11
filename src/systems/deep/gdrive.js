export default {
  reqs: {
    fn: [
      '**Store and sync files** across devices.',
      '**Share by permission**: viewer, commenter, editor, or link access.',
      '**Edit documents together** and see changes live.',
      '**Version history** and restore.',
    ],
    nfn: [
      '**Durable**: files are never lost.',
      '**Convergent**: all editors end up with the same document.',
      '**Secure**: permissions checked on every access.',
      '**Responsive** local typing even over slow networks.',
    ],
    est: {
      title: 'Why not copy files for each share? (worked example)',
      note: 'All numbers are invented for practice. They are not Google figures.',
      rows: [
        ['A 20 MB file shared with', '50 people', 'Assumption.'],
        ['Storage if copied per person', '50 × 20 MB = 1 GB', 'And every copy goes stale when the original changes.'],
        ['Storage if shared by reference', '20 MB + 50 small permission entries', 'One document, one truth.'],
        ['Edits per second in a busy doc', '10 people × ~2 ops/s = 20', 'Assumption. Small operations, not whole files.'],
      ],
    },
  },
  components: [
    { icon: '🖥️', n: 'Clients (web, desktop, mobile)', what: 'Show files and the editor, and send changes.', why: 'The editor must feel instant even with latency, so it applies your edits locally first.', build: 'Apply each local edit immediately, send it to the server as an operation, and apply remote operations when they arrive (after transforming them).', scale: 'Handle offline: queue operations and send them on reconnect.' },
    { icon: '🔐', n: 'Authentication and authorisation', what: 'Identifies the user and checks what they may do with a given file.', why: 'Sharing is the product. A bug here leaks private data.', build: 'On **every** request, check the user’s permission on that file ID (and on its parent folders if you support inheritance). Never trust a client-supplied role.', scale: 'Cache permission lookups briefly, with invalidation when sharing changes.' },
    { icon: '🗂️', n: 'Metadata service', what: 'Knows each file’s ID, name, owner, parent folder, version and permissions.', why: 'It separates “what and who” from the bytes themselves.', build: 'A transactional database. A file is identified by an **ID**, not its path, so renames and moves are cheap and links keep working.', scale: 'Shard by owner or file ID. Index parent folder for listing.' },
    { icon: '🔗', n: 'Sharing / ACL store', what: 'Permission entries: (file, user or group, role) and link-sharing settings.', why: 'Sharing adds an entry instead of copying data.', build: 'Store `file_id, principal, role`. Resolve groups. Link sharing is a special principal (“anyone with the link”) with a secret token.', scale: 'Fast lookup by (file, user). Audit changes.' },
    { icon: '🧱', n: 'Content storage', what: 'Holds the file bytes durably.', why: 'Google has not published Drive’s storage internals, so this is the common pattern: replicated distributed storage, bytes separate from metadata. The Dropbox case shows one published design.', build: 'Use resumable, chunked uploads so large files survive network drops (Google’s Drive API offers resumable uploads).', scale: 'Replicate across failure domains; encrypt at rest.' },
    { icon: '🧑‍🤝‍🧑', n: 'Collaboration server', what: 'Receives operations from editors, orders them, transforms concurrent ones and broadcasts the results.', why: 'Google’s blog says Docs uses operational transformation with a protocol to keep clients and server in step.', build: 'Keep one authoritative ordering per document. Track the **revision** each client’s operation was based on, transform it against operations it has not seen, apply, then broadcast.', scale: 'Route all editors of one document to the same server so ordering stays simple.' },
    { icon: '📜', n: 'Operation log and version history', what: 'A record of every edit as an operation.', why: 'Replaying the log rebuilds any past version, giving history and undo for free.', build: 'Append operations to a durable log, and periodically save **snapshots** so rebuilding does not replay from the beginning.', scale: 'Compact old history; snapshot by time or operation count.' },
    { icon: '🔎', n: 'Search and previews (general)', what: 'Find files by name and content, and show thumbnails.', why: 'Large drives are unusable without search.', build: 'Index metadata and extracted text in a search service, updated asynchronously after changes. This is a typical design, not a statement about Google’s.', scale: 'Respect permissions in results.' },
  ],
  concepts: [
    { t: 'Metadata vs content', body: 'Names, folders, owners and permissions change constantly and need transactions. File bytes are large and rarely change. Keep them in different systems.' },
    { t: 'Sharing by reference', body: 'A share is a row that says “Maya may edit file F”. There is one file F. Changes are instantly visible to everyone because there is nothing to sync between copies.' },
    { t: 'Why “last save wins” fails', body: 'If two people edit the same document and each saves the whole file, one person’s work is overwritten. Real-time editing needs to merge **edits**, not replace **files**.' },
    { t: 'Operational transformation (OT)', body: 'Edits are described as small **operations**, like “insert ‘X’ at position 2”. When two people edit at once, an operation made against an older version is **transformed** so its position still means what the author intended. Example: text is `ABC`. Ana inserts `X` at 0; Ben, at the same time, deletes `C` (position 2). After Ana’s insert, Ben’s delete must shift to position 3. The server applies transformations so every client ends with the same text.' },
    { t: 'Convergence', body: 'The goal is that after all operations are delivered, **every editor sees identical content**, regardless of the order they arrived in locally. This is what OT’s transformation rules must guarantee, and why it is hard to get right.' },
    { t: 'OT vs CRDT', body: '**CRDTs** give each character or element a unique identity so edits commute without a central transformer. They suit peer-to-peer and offline-heavy use but carry more metadata. OT is simpler to reason about with a central server but its transformation functions are subtle. Both are valid; Google’s blog describes OT for Docs.' },
    { t: 'Optimistic local application', body: 'Show your own typing immediately; do not wait for the server. If the server transforms things later, adjust. This hides latency.' },
    { t: 'Permission checks on every access', body: 'Links, inheritance and group membership all change over time. Checking at the moment of access (not when the link was created) ensures revoking access takes effect.' },
  ],
  code: [
    {
      title: 'Transforming one insert against another (sketch)', lang: 'JavaScript',
      src: `// op = { type: 'insert', pos, text }
// Transform "mine" so it still applies after "theirs" has already been applied.
function transformInsert(mine, theirs) {
  if (theirs.pos < mine.pos || (theirs.pos === mine.pos && theirs.clientId < mine.clientId)) {
    return { ...mine, pos: mine.pos + theirs.text.length };   // shift right
  }
  return mine;                                                  // unaffected
}
// The tie-break on clientId makes both sides pick the same order, so they converge.
// Real editors also need insert/delete, delete/delete, formatting and more.`,
    },
    {
      title: 'Permission check (sketch)', lang: 'SQL',
      src: `CREATE TABLE file_acl (
  file_id   BIGINT,
  principal TEXT,            -- user id, group id, or 'link:<token>'
  role      TEXT,            -- 'viewer' | 'commenter' | 'editor' | 'owner'
  PRIMARY KEY (file_id, principal)
);

-- on every request:
-- SELECT role FROM file_acl
--  WHERE file_id = :f AND principal IN (:userId, :userGroups, :linkToken);`,
    },
  ],
  build: [
    { h: 'Upload and list files', t: 'Object storage for bytes, a database for file records. Owner-only access.' },
    { h: 'Add sharing with an ACL table', t: 'Share by reference. Check permission on every request.' },
    { h: 'Add resumable chunked upload', t: 'So big files survive flaky connections.' },
    { h: 'Add real-time editing', t: 'A collaboration server that orders operations per document, with OT (or a CRDT library) for concurrent edits.' },
    { h: 'Add history', t: 'Store the operation log and snapshots. Offer restore.' },
    { h: 'Add search and offline', t: 'Asynchronous indexing that respects permissions, and a client-side queue for offline edits.' },
  ],
  mistakes: [
    '**Copying files on share.** It wastes storage and drifts out of date.',
    '**Last-save-wins** for shared documents.',
    '**Checking permissions only in the UI.** Enforce them on the server, on every call.',
    '**Using paths as identity**, so renames break links.',
    '**No snapshots**, making history reconstruction slow.',
    '**Search results that ignore permissions.**',
  ],
};
