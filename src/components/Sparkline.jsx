export default function Sparkline({ data, max, color, height = 44, fill = true }) {
  const w = 240;
  const pts = data.length ? data : [0];
  const m = max || Math.max(...pts, 1);
  const step = w / Math.max(59, pts.length - 1);
  const xy = pts.map((v, i) => [i * step, height - 3 - Math.min(1, v / m) * (height - 8)]);
  const line = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = `${line} L${xy[xy.length - 1][0].toFixed(1)},${height} L0,${height} Z`;
  const id = `g${color.replace('#', '')}`;
  return (
    <svg viewBox={`0 0 ${w} ${height}`} className="spark" preserveAspectRatio="none">
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity=".35" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {fill && <path d={area} fill={`url(#${id})`} />}
      <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
