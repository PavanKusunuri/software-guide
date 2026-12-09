import { useEffect, useRef, useState } from 'react';
import Sparkline from '../components/Sparkline.jsx';
import { Badge, Sources } from './Badge.jsx';
import { LADDER, createPlayer, step } from './abr.js';

const SPEEDS = [0.3, 1, 3, 6, 12, 30];

export default function AbrLab() {
  const [speed, setSpeed] = useState(2); // index into SPEEDS
  const [adaptive, setAdaptive] = useState(true);
  const [player, setPlayer] = useState(createPlayer);
  const [tunnel, setTunnel] = useState(0);
  const [on, setOn] = useState(false);
  const ref = useRef({});
  ref.current = { speed, adaptive, tunnel };
  const box = useRef(null);

  // run only while the lab is on screen
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting));
    if (box.current) io.observe(box.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!on) return undefined;
    const id = setInterval(() => {
      const { speed: s, adaptive: a, tunnel: t } = ref.current;
      const wobble = 1 + 0.18 * Math.sin(Date.now() / 900);
      const mbps = t > 0 ? 0.08 : SPEEDS[s] * wobble;
      if (t > 0) setTunnel(t - 1);
      setPlayer((p) => step(p, mbps, a));
    }, 500);
    return () => clearInterval(id);
  }, [on]);

  const [quality, bitrate] = LADDER[player.rung];
  const stalled = !player.playing;
  const switchMode = (v) => { setAdaptive(v); setPlayer(createPlayer()); };

  return (
    <div className="panel yt-lab" ref={box} id="yt-abr">
      <h3 className="yt-h3">📶 Lab: adaptive bitrate on a shaky network <Badge level="model" /></h3>
      <p className="yt-blurb">The video exists in many sizes, and the player picks one for each next piece. Change the network, drive into a tunnel, then switch adaptation off. Each half second here is one second of viewing.</p>
      <div className="yt-two">
        <div>
          <div className={`yt-screen ${stalled ? 'stalled' : ''}`} style={{ filter: stalled ? undefined : `blur(${Math.max(0, 5 - player.rung) * 0.7}px)` }}>
            <span>{stalled ? '⏳ buffering…' : '🏔️🚴‍♂️🌲'}</span>
          </div>
          <div className="yt-buffer" aria-label={`${Math.round(player.buffer)} seconds buffered`}><i style={{ width: `${(player.buffer / 30) * 100}%` }} /></div>
          <div className="yt-sums">
            <div><b>{quality}</b><span>{bitrate} Mbps rendition</span></div>
            <div><b>{Math.round(player.buffer)} s</b><span>buffered</span></div>
            <div><b className={player.stalls ? 'red' : ''}>{player.stalls}</b><span>stalls</span></div>
            <div><b>{player.stalledFor} s</b><span>stuck mid-video</span></div>
          </div>
        </div>
        <div>
          <div className="yt-opts">
            <button className={`chip wide ${adaptive ? 'on' : ''}`} aria-pressed={adaptive} onClick={() => switchMode(true)}>Adaptive</button>
            <button className={`chip wide ${!adaptive ? 'on' : ''}`} aria-pressed={!adaptive} onClick={() => switchMode(false)}>Always 1080p</button>
          </div>
          <label className="yt-slider">
            <span>Network speed <b>{tunnel > 0 ? 'tunnel!' : `~${SPEEDS[speed]} Mbps`}</b></span>
            <input type="range" min="0" max={SPEEDS.length - 1} value={speed} onChange={(e) => setSpeed(+e.target.value)} />
          </label>
          <div className="yt-actions">
            <button className="btn small danger" onClick={() => setTunnel(14)}>🚇 Enter a tunnel</button>
            <button className="btn small" onClick={() => setPlayer(createPlayer())}>↺ Restart video</button>
          </div>
          <div className="sparks yt-sparks">
            <div><span>Network (Mbps)</span><Sparkline data={player.net} max={20} color="#4cc9f0" /></div>
            <div><span>Chosen rendition (Mbps)</span><Sparkline data={player.pick} max={20} color="#f5c542" /></div>
          </div>
        </div>
      </div>
      <p className="yt-fine">YouTube has written about its adaptive bitrate logic avoiding resolutions a device cannot decode smoothly; the selection rule here is a simple stand-in.</p>
      <Sources keys={['abr']} />
    </div>
  );
}
