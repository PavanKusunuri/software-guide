import { SchedulerDemo, RaceDemo, DeadlockDemo, QueueDemo, PagingDemo, GcDemo, EventLoopDemo } from './demosA.jsx';
import { TcpDemo, HttpDemo, LsmDemo, IsolationDemo, WalDemo } from './demosB.jsx';

export const CS_DEMOS = {
  'processes-threads': SchedulerDemo,
  'race-conditions': RaceDemo,
  deadlocks: DeadlockDemo,
  'producer-consumer': QueueDemo,
  'virtual-memory': PagingDemo,
  'stack-heap-gc': GcDemo,
  'event-loop': EventLoopDemo,
  tcp: TcpDemo,
  'http-versions': HttpDemo,
  'btree-lsm': LsmDemo,
  'isolation-levels': IsolationDemo,
  'wal-recovery': WalDemo,
};
