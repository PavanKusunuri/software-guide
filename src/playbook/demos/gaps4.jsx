/* Simulators for lessons 132-137. The logic is in gapModels2.js. */
import { useState } from 'react';
import { Demo, Slider, Seg, Stat, Meter, LineChart, fmtN, fmtMs } from '../ui.jsx';
import * as M from './gapModels2.js';

export function SpeedDemo() {
  const [rate, setRate] = useState(100); const [workers, setWorkers] = useState(20); const [ms, setMs] = useState(100);
  const r = M.queueModel(rate, workers, ms); const full = !Number.isFinite(r.latency);
  const xs = Array.from({ length: 30 }, (_, i) => (r.capacity * i) / 31);
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Average time of a request as the arrival rate rises towards the capacity of <b>{fmtN(r.capacity)}/s</b>.</p>
        <LineChart series={[{ data: xs.map((x) => M.queueModel(x, workers, ms).latency), color: '#4cc9f0' }]} yFmt={fmtMs} />
        <Meter label="Workers busy" value={r.busy} right={`${Math.round(r.busy * 100)}%`} />
      </>}
      controls={<>
        <Slider label="Requests arriving per second" value={rate} min={10} max={600} step={10} onChange={setRate} />
        <Slider label="Workers" value={workers} min={1} max={60} onChange={setWorkers} />
        <Slider label="Work per request" value={ms} min={10} max={500} step={10} onChange={setMs} fmt={fmtMs} />
      </>}
      stats={<>
        <Stat label="Capacity" value={`${fmtN(r.capacity)}/s`} />
        <Stat label="Average latency" value={full ? 'grows without end' : fmtMs(r.latency)} tone={full ? 'bad' : r.busy > 0.85 ? 'warn' : 'ok'} />
        <Stat label="In progress" value={full ? '∞' : fmtN(r.inProgress)} sub="rate × time" />
      </>}
      note="A model with random arrivals and equal workers. Real systems are burstier, so the bend often comes earlier."
    />
  );
}

export function IpDemo() {
  const [first, setFirst] = useState(10); const [prefix, setPrefix] = useState(24); const [hosts, setHosts] = useState(500);
  const base = { 10: '10.0.0.0', 172: '172.20.0.0', 192: '192.168.0.0', 8: '8.8.0.0' }[first];
  // the network address for this prefix, and whether the whole range stays inside the private block
  const num = base.split('.').reduce((a, b) => a * 256 + Number(b), 0);
  const start = num - (num % M.subnetSize(prefix));
  const ip = [24, 16, 8, 0].map((s) => Math.floor(start / 2 ** s) % 256).join('.');
  const kind = !M.isPrivate(base) ? 'Public' : prefix >= { 10: 8, 172: 12, 192: 16 }[first] ? 'Private' : 'Partly public';
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">The range <b>{ip}/{prefix}</b></p>
        <Meter label="Network bits" value={prefix} max={32} tone="ok" right={`${prefix} of 32`} />
        <p className="pb-hintline">{32 - prefix} bits are left for machines, so there are 2<sup>{32 - prefix}</sup> = <b>{M.subnetSize(prefix).toLocaleString('en-US')}</b> addresses.</p>
        <p className="pb-hintline">For {hosts.toLocaleString('en-US')} machines (plus 5 reserved, as on AWS) the smallest subnet is <b>/{M.prefixFor(hosts)}</b>.</p>
      </>}
      controls={<>
        <Seg label="Range starts with" value={first} onChange={setFirst} options={[10, 172, 192, 8].map((v) => ({ v, l: v }))} />
        <Slider label="Prefix length" value={prefix} min={8} max={30} onChange={setPrefix} fmt={(v) => `/${v}`} />
        <Slider label="Machines needed" value={hosts} min={10} max={5000} step={10} onChange={setHosts} fmt={(v) => v.toLocaleString('en-US')} />
      </>}
      stats={<>
        <Stat label="Addresses" value={M.subnetSize(prefix).toLocaleString('en-US')} />
        <Stat label="Kind" value={kind} tone={kind === 'Private' ? 'ok' : 'warn'} />
      </>}
    />
  );
}

export function RuntimeDemo() {
  const [kind, setKind] = useState('vm'); const [app, setApp] = useState(200);
  const r = M.RUNTIMES[kind]; const n = M.fitCount(kind, app);
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">How many copies fit on one machine with 64 GB of memory:</p>
        {Object.keys(M.RUNTIMES).map((k) => <Meter key={k} label={{ vm: 'Virtual machines', micro: 'Micro VMs', container: 'Containers' }[k]} value={M.fitCount(k, app)} max={M.fitCount('container', app)} tone={k === kind ? 'ok' : 'warn'} right={M.fitCount(k, app)} />)}
      </>}
      controls={<>
        <Seg label="Runtime" value={kind} onChange={setKind} options={[{ v: 'vm', l: 'VM' }, { v: 'micro', l: 'Micro VM' }, { v: 'container', l: 'Container' }]} />
        <Slider label="Memory the application needs" value={app} min={50} max={4000} step={50} onChange={setApp} fmt={(v) => `${v} MB`} />
      </>}
      stats={<>
        <Stat label="Copies" value={n} />
        <Stat label="Overhead each" value={`~${r.overhead} MB`} />
        <Stat label="Start" value={r.start} />
        <Stat label="Shares" value={r.shares} />
      </>}
      note="Overheads are typical round figures. Real ones depend on the operating system and the runtime."
    />
  );
}

export function HeartbeatDemo() {
  const [interval, setI] = useState(1); const [timeout, setT] = useState(2); const [jitter, setJ] = useState(1); const [pause, setP] = useState(4);
  const r = M.detector({ interval, timeout, jitter, pause });
  const xs = Array.from({ length: 19 }, (_, i) => 1 + i * 0.5);
  const alarms = xs.map((t) => M.detector({ interval, timeout: t, jitter, pause }).falseAlarms);
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">False alarms in 2,000 heartbeats from a <b>healthy</b> machine, for timeouts from 1 to 10 seconds.</p>
        <LineChart series={[{ data: alarms, color: '#ff7a59' }]} yMax={Math.max(10, ...alarms) * 1.1} />
      </>}
      controls={<>
        <Slider label="Heartbeat every" value={interval} min={0.5} max={3} step={0.5} onChange={setI} fmt={(v) => `${v} s`} />
        <Slider label="Timeout" value={timeout} min={1} max={10} step={0.5} onChange={setT} fmt={(v) => `${v} s`} />
        <Slider label="Network delay varies by up to" value={jitter} min={0} max={3} step={0.5} onChange={setJ} fmt={(v) => `${v} s`} />
        <Slider label="Rare pauses of" value={pause} min={0} max={8} onChange={setP} fmt={(v) => `${v} s`} />
      </>}
      stats={<>
        <Stat label="False alarms" value={r.falseAlarms} tone={r.falseAlarms ? 'bad' : 'ok'} />
        <Stat label="Time to notice a real crash" value={`up to ~${r.detect} s`} sub="plus network delay" />
      </>}
    />
  );
}

export function ViewDemo() {
  const [mode, setMode] = useState('none'); const [reads, setReads] = useState(500); const [writes, setWrites] = useState(1000); const [everyMin, setE] = useState(10);
  const cfg = { reads, writes, rows: 2_000_000, everyMin }; const r = M.viewCost(mode, cfg);
  const max = M.viewCost('none', cfg).work;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Rows touched per hour to answer “sales today” over 2 million orders.</p>
        {[['none', 'Query every time'], ['refresh', 'Refreshed view'], ['incremental', 'Updated on each write']].map(([k, l]) => <Meter key={k} label={l} value={Math.log10(M.viewCost(k, cfg).work + 1)} max={Math.log10(max + 1)} tone={k === mode ? 'ok' : 'warn'} right={fmtN(M.viewCost(k, cfg).work)} />)}
        <p className="pb-hintline">The bars use a log scale.</p>
      </>}
      controls={<>
        <Seg label="Method" value={mode} onChange={setMode} options={[{ v: 'none', l: 'No view' }, { v: 'refresh', l: 'Scheduled' }, { v: 'incremental', l: 'Incremental' }]} />
        <Slider label="Reads per hour" value={reads} min={1} max={5000} onChange={setReads} />
        <Slider label="New orders per hour" value={writes} min={0} max={100000} step={1000} onChange={setWrites} fmt={fmtN} />
        <Slider label="Refresh every" value={everyMin} min={1} max={60} onChange={setE} fmt={(v) => `${v} min`} disabled={mode !== 'refresh'} />
      </>}
      stats={<>
        <Stat label="Rows per hour" value={fmtN(r.work)} />
        <Stat label="Answer can be old" value={r.stale} tone={r.stale === 'never' ? 'ok' : 'warn'} />
      </>}
    />
  );
}

export function TrainingDemo() {
  const [gpus, setG] = useState(8); const [compute, setC] = useState(800); const [comm, setM] = useState(10);
  const r = M.trainStep(gpus, compute, comm);
  const xs = [1, 2, 4, 8, 16, 32, 64, 128];
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Time of one training step with 1, 2, 4 … 128 GPUs.</p>
        <LineChart series={[{ data: xs.map((g) => M.trainStep(g, compute, comm).time), color: '#46d18c' }]} yFmt={fmtMs} />
        <Meter label="Efficiency" value={r.efficiency} tone={r.efficiency > 0.7 ? 'ok' : 'warn'} right={`${Math.round(r.efficiency * 100)}%`} />
      </>}
      controls={<>
        <Seg label="GPUs" value={gpus} onChange={setG} options={xs.map((v) => ({ v, l: v }))} />
        <Slider label="Compute for the whole batch on one GPU" value={compute} min={100} max={4000} step={100} onChange={setC} fmt={fmtMs} />
        <Slider label="Communication per doubling" value={comm} min={1} max={100} onChange={setM} fmt={fmtMs} />
      </>}
      stats={<>
        <Stat label="Step" value={fmtMs(r.time)} />
        <Stat label="Speed-up" value={`${r.speedup.toFixed(1)}×`} />
      </>}
      note="A simple model: compute divides by the number of GPUs, communication grows slowly with it."
    />
  );
}
