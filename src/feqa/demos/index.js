import { VirtualListDemo, ProfilerDemo, RerenderDemo, MainThreadDemo, JankDemo } from './render.jsx';
import { GlobalLoadDemo, LeakDemo, PeakDemo, MonitorDemo, RealtimeUiDemo } from './runtime.jsx';
import { DependencyDemo, MigrationDemo, ClientSecurityDemo, BrowserGlitchDemo, AbTestDemo } from './delivery.jsx';

export const FE_DEMOS = {
  'long-list': VirtualListDemo,
  'global-load': GlobalLoadDemo,
  'memory-leak': LeakDemo,
  'dependency-upgrade': DependencyDemo,
  'devtools-profiling': ProfilerDemo,
  'legacy-migration': MigrationDemo,
  'client-security': ClientSecurityDemo,
  'browser-glitches': BrowserGlitchDemo,
  'peak-traffic': PeakDemo,
  'state-rerenders': RerenderDemo,
  monitoring: MonitorDemo,
  'main-thread': MainThreadDemo,
  'ab-testing': AbTestDemo,
  'janky-animation': JankDemo,
  'realtime-react': RealtimeUiDemo,
};
