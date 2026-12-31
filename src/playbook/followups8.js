/* Follow-up questions for lessons 138-147: [question, short answer]. */
export const FU8 = {
  'bulk-import-export': [
    ['Stop at the first bad row, or carry on?', 'Usually carry on and report the bad rows. Stop when rows depend on each other, or when so many fail that the file is probably the wrong one.'],
    ['How do you upload a very large file reliably?', 'Upload straight to object storage in parts, with a signed link. A failed part is sent again on its own, and your application servers never carry the bytes.'],
    ['How do you export millions of rows without harming the live database?', 'Run it as a background job, read in small batches by key, preferably from a replica, and stream the output to a file.'],
  ],
  'mobile-architecture': [
    ['Two devices edit the same note while offline. What happens?', 'You need a rule: last write wins, merge field by field, keep both copies for the user, or use a data type designed to merge. Choose it before shipping.'],
    ['How do you handle old app versions?', 'Keep API changes additive, send the app version with requests, watch which versions are still active, and have a minimum version that shows an upgrade screen.'],
    ['Polling, a live connection or push notifications?', 'A live connection while the app is open and needs instant updates; push to wake it when closed; occasional polling only for things that can wait.'],
  ],
  webrtc: [
    ['Why is signalling not part of the standard?', 'Every application already has its own users, rooms and servers. The standard fixes what must interoperate between the two ends and leaves the introduction to you.'],
    ['How does a call survive a weak network?', 'The sender lowers bitrate and resolution, lost packets are repaired or skipped, and with an SFU each viewer can be sent a smaller version.'],
    ['Is a call through an SFU still end-to-end encrypted?', 'Not by default: the media is encrypted to the server and again from it. Keeping the server unable to see it needs an extra layer of encryption by the app.'],
  ],
  'message-ordering': [
    ['A message keeps failing. Block the partition or set it aside?', 'Block if later messages would be wrong without it. Set it aside only if they are independent, or set aside every later message of the same key too.'],
    ['How do you handle a key that is far busier than the rest?', 'Give it its own partition, or split it into sub-keys when order is only needed within a smaller unit, such as one conversation instead of one company.'],
    ['Can you have both global order and high throughput?', 'Not cheaply. One sequence has to be handed out in one place. Usually order per entity is enough, and timestamps serve for reports.'],
  ],
  'storage-engines': [
    ['Why is a B-tree only a few levels deep for millions of rows?', 'Each page holds hundreds of keys, so every level multiplies the reachable rows by hundreds. Three or four levels cover hundreds of millions.'],
    ['What is the difference between leveled and tiered compaction?', 'Leveled keeps one sorted run per level: faster reads and less space, more rewriting. Tiered lets several runs pile up: less rewriting, slower reads and more space.'],
    ['Why can an LSM database stall under heavy writing?', 'Compaction is background work. If data arrives faster than files can be merged, the database has to slow or pause writes until it catches up.'],
  ],
  'cpu-os-caching': [
    ['What is false sharing?', 'Two threads write different variables that sit in one cache line. Each write takes the line away from the other core, although they share no data.'],
    ['Why is an array often faster than a linked list?', 'Array elements sit next to each other, so one cache line brings several and the processor can fetch ahead. List nodes can be anywhere.'],
    ['What does fsync cost, and when do you need it?', 'It waits for the device to confirm, often milliseconds. You need it before telling someone their data is safe. Databases group many commits into one.'],
  ],
  'api-plans': [
    ['Block at the limit or charge overage?', 'Block on free plans, so nobody gets a bill by surprise. For paying customers offer overage with alerts and a spending cap they choose.'],
    ['How do you enforce a quota across many gateway servers?', 'Keep the counters in a shared fast store, or give each server a share of the allowance and refill it. Small overshoot is usually acceptable.'],
    ['What if the metering pipeline is down?', 'Keep serving, buffer the events durably and add them up later. Losing money on a few events is better than an outage, unless the limit protects you from large costs.'],
  ],
  'safe-rollouts': [
    ['How long should a canary run?', 'Long enough to see the failure you fear and to receive real traffic, including slow problems such as a memory leak. Minutes for crashes, hours or days for leaks.'],
    ['How do you change a database schema safely?', 'In steps that both versions can live with: add the new, write both, copy old data, switch reads, and remove the old only much later.'],
    ['What can a feature flag do that rollback cannot?', 'It switches one behaviour off in seconds without shipping anything, and can do so for some users only. The flag system must itself be dependable.'],
  ],
  'blockchain-basics': [
    ['Why wait for several confirmations?', 'Two producers can build on the same block, and one branch is later dropped. Each extra block makes it much less likely that yours is in the dropped one.'],
    ['When is a normal database the better choice?', 'Whenever one party can be trusted to run it, or a court or contract can settle disputes. It is far faster, cheaper, private and easy to correct.'],
    ['What goes on the chain and what stays off?', 'Keep large or private data off the chain and store only its hash there. The hash shows later that the data has not changed.'],
  ],
  'capacity-planning': [
    ['Why not run servers at 95%?', 'Waiting time grows steeply near full, a burst has nowhere to go, and losing one machine pushes the rest over the limit.'],
    ['Does autoscaling make capacity planning unnecessary?', 'No. Scaling takes minutes, cloud quotas and databases have limits, and somebody still has to set the maximum and pay for it.'],
    ['How do you prepare for an event with no history?', 'Estimate from expected users and actions per user, take a wide margin, load test to that figure and decide in advance what to switch off if it is exceeded.'],
  ],
};
