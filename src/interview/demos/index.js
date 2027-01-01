import { AcidDemo, IsolationDemo, LockDemo, JoinDemo, WindowDemo, NormalDemo, ChooseDbDemo } from './db.jsx';
import { SolidDemo, ParkingDemo, LruDemo, ElevatorDemo, SplitDemo } from './lld.jsx';
import { ProcessDemo, RaceDemo, DeadlockDemo, GcDemo, EventLoopDemo } from './os.jsx';
import { UrlDemo, TcpUdpDemo, HttpDemo, ApiDemo } from './net.jsx';
import { EstimateDemo, ShortUrlDemo, RingDemo, NotifyDemo, TypeaheadDemo, CrawlerDemo, SyncDemo, LsmDemo, CollabDemo } from './sys.jsx';
import { StarDemo, ProjectDemo, QuestionDemo } from './behave.jsx';

export const IV_DEMOS = {
  acid: AcidDemo, isolation: IsolationDemo, 'locks-mvcc': LockDemo, 'sql-joins': JoinDemo, 'group-window': WindowDemo, normalization: NormalDemo, 'sql-vs-nosql': ChooseDbDemo,
  solid: SolidDemo, 'parking-lot': ParkingDemo, 'lru-cache': LruDemo, elevator: ElevatorDemo, splitwise: SplitDemo,
  'process-thread': ProcessDemo, 'race-conditions': RaceDemo, deadlock: DeadlockDemo, 'memory-gc': GcDemo, 'event-loop': EventLoopDemo,
  'type-url': UrlDemo, 'tcp-udp': TcpUdpDemo, 'http-versions': HttpDemo, 'api-styles': ApiDemo,
  'sd-method': EstimateDemo, 'url-shortener': ShortUrlDemo, 'consistent-hashing': RingDemo, notifications: NotifyDemo, typeahead: TypeaheadDemo, 'web-crawler': CrawlerDemo, 'file-sync': SyncDemo, 'kv-store': LsmDemo, 'collab-editing': CollabDemo,
  star: StarDemo, 'project-deep-dive': ProjectDemo, 'conflict-failure': QuestionDemo,
};
