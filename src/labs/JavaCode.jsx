import { Code } from '../playbook/kit.jsx';
import lru from '../lld/java/lru/LruCache.java?raw';
import parking from '../lld/java/parking/ParkingLot.java?raw';
import elevator from '../lld/java/elevator/ElevatorSystem.java?raw';
import ratelimit from '../lld/java/ratelimit/RateLimiter.java?raw';
import splitwise from '../lld/java/splitwise/ExpenseService.java?raw';
import vending from '../lld/java/vending/VendingMachine.java?raw';
import scheduler from '../lld/java/scheduler/JobScheduler.java?raw';
import bank from '../lld/java/bank/Bank.java?raw';
import inventory from '../lld/java/inventory/Inventory.java?raw';
import notify from '../lld/java/notify/NotificationService.java?raw';
import meeting from '../lld/java/meeting/RoomScheduler.java?raw';
import './labs.css';

/* The files shown are the ones that src/lld/java/run-tests.sh compiles and tests. */
export const JAVA = {
  'lru-cache': ['LruCache.java', lru], 'parking-lot': ['ParkingLot.java', parking], elevator: ['ElevatorSystem.java', elevator], 'rate-limiter-lld': ['RateLimiter.java', ratelimit],
  splitwise: ['ExpenseService.java', splitwise], 'vending-machine': ['VendingMachine.java', vending], 'job-scheduler': ['JobScheduler.java', scheduler],
  'bank-ledger': ['Bank.java', bank], 'inventory-reservation': ['Inventory.java', inventory], 'notification-service': ['NotificationService.java', notify], 'meeting-rooms': ['RoomScheduler.java', meeting],
};

export default function JavaCode({ id, intro }) {
  const [title, src] = JAVA[id];
  return (
    <details className="lbo-java">
      <summary>☕ Show {title}</summary>
      <p className="pb-dim">{intro}</p>
      <Code code={{ title, lang: 'java', src: src.replace(/^package .*;\s+/, '') }} />
    </details>
  );
}
