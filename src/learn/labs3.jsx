import { useEffect, useRef, useState } from 'react';

/* Labs for the HTML & CSS track. They style real elements, so what you see is the browser's own result.
   Same building blocks and CSS (.lab-*) as labs.jsx. */

const Seg = ({ value, onChange, options, label }) => (
  <div className="lab-seg" role="group" aria-label={label}>
    {options.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return <button key={v} className={value === v ? 'on' : ''} aria-pressed={value === v} onClick={() => onChange(v)}>{l}</button>; })}
  </div>
);
const Range = ({ label, value, onChange, min = 0, max, step = 1, unit = 'px' }) => (
  <label className="csl-range"><span>{label}</span><input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} /><b>{value}{unit}</b></label>
);

/* ---------- Box model: sizes are measured, not calculated ---------- */
function BoxModelLab() {
  const [s, set] = useState({ width: 160, padding: 20, border: 6, margin: 16 });
  const [sizing, setSizing] = useState('content-box');
  const [m, setM] = useState(null);
  const ref = useRef(null);
  const up = (k) => (v) => set((x) => ({ ...x, [k]: v }));
  useEffect(() => {
    const el = ref.current; const c = getComputedStyle(el);
    const visible = el.offsetWidth;
    setM({ visible, content: Math.round(visible - 2 * parseFloat(c.paddingLeft) - 2 * parseFloat(c.borderLeftWidth)), total: visible + 2 * s.margin });
  }, [s, sizing]);
  return (
    <div className="lab">
      <div className="lab-row"><Seg label="box-sizing" value={sizing} onChange={setSizing} options={['content-box', 'border-box']} /></div>
      <div className="lab-grid2">
        <div className="csl-ranges">
          <Range label="width" value={s.width} onChange={up('width')} min={100} max={180} />
          <Range label="padding" value={s.padding} onChange={up('padding')} max={30} />
          <Range label="border" value={s.border} onChange={up('border')} max={16} />
          <Range label="margin" value={s.margin} onChange={up('margin')} max={24} />
        </div>
        <div className="csl-stage csl-center">
          <div className="csl-margin" style={{ padding: s.margin }}>
            <div ref={ref} className="csl-box" style={{ boxSizing: sizing, width: s.width, padding: s.padding, borderWidth: s.border }}><span>content</span></div>
          </div>
        </div>
      </div>
      {m && <p className="lab-note" aria-live="polite">Measured in your browser: content <b>{m.content}px</b>, visible box <b>{m.visible}px</b>, with margin <b>{m.total}px</b>. {sizing === 'border-box' ? 'With border-box the visible box is exactly the width you set, and padding and border come off the content.' : `With content-box you asked for ${s.width}px and got ${m.visible}px.`}</p>}
    </div>
  );
}

/* ---------- Position: real positioned element in a scrolling frame ---------- */
const POS = {
  static: 'Normal flow. top and left have no effect.',
  relative: 'Moved from its own place. The gap stays where it was.',
  absolute: 'Out of the flow: the next paragraph moves up. It refers to the nearest positioned ancestor.',
  fixed: 'Refers to the window and ignores scrolling. Here the frame plays the part of the window.',
  sticky: 'Scrolls normally until it reaches the top edge of the frame, then it sticks until its parent ends.',
};
function PositionLab() {
  const [pos, setPos] = useState('static');
  const [anchor, setAnchor] = useState(true);
  const [ctx, setCtx] = useState(false);
  const style = pos === 'static' ? {} : pos === 'sticky' ? { position: 'sticky', top: 0 } : { position: pos, top: 12, right: 12 };
  return (
    <div className="lab">
      <div className="lab-row"><Seg label="position" value={pos} onChange={setPos} options={Object.keys(POS)} />
        <label><input type="checkbox" checked={anchor} onChange={(e) => setAnchor(e.target.checked)} /> parent is <code>position: relative</code></label></div>
      {/* The transform makes this frame the containing block for fixed children, like a small window. */}
      <div className="csl-window">
        <div className="csl-scroll" tabIndex={0} role="region" aria-label="Scrollable example">
          <p>Page text above the card. Scroll inside this frame.</p>
          <div className="csl-parent" style={{ position: anchor ? 'relative' : 'static' }}>
            <small>parent</small>
            <p>First paragraph</p>
            <div className="csl-target" style={style}>target</div>
            <p>Second paragraph</p><p>Third paragraph</p><p>Fourth paragraph</p>
          </div>
          <p>Text after the card.</p><p>More text.</p><p>More text.</p><p>More text.</p><p>The end.</p>
        </div>
      </div>
      <p className="lab-note" aria-live="polite"><b>{pos}</b>: {POS[pos]}{pos === 'absolute' && !anchor ? ' The parent is static now, so the target refers to the frame instead.' : ''}</p>
      <div className="lab-card">
        <h5>z-index: 9999 against z-index: 2</h5>
        <label><input type="checkbox" checked={ctx} onChange={(e) => setCtx(e.target.checked)} /> header has <code>opacity: .99</code></label>
        <div className="csl-z">
          <div className="csl-head" style={{ opacity: ctx ? 0.99 : undefined }}>header<div className="csl-menu">menu, z-index 9999</div></div>
          <div className="csl-banner">banner, z-index 2</div>
        </div>
        <p className={`lab-note ${ctx ? 'bad' : 'ok'}`}>{ctx ? 'The header is a stacking context now. 9999 counts only inside it, and the banner covers the menu.' : 'No stacking context in between: 9999 and 2 are compared directly, and the menu wins.'}</p>
      </div>
    </div>
  );
}

/* ---------- Specificity: count it, and let the browser confirm it ---------- */
const FN = /:(is|not|has|where)\(/;
const splitTop = (s) => { const out = []; let d = 0, cur = ''; for (const ch of s) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { out.push(cur); cur = ''; } else cur += ch; } return [...out, cur]; };
const more = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
export function specificity(selector) {
  let s = selector; const sum = [0, 0, 0];
  for (let m = s.match(FN); m; m = s.match(FN)) {
    let d = 0, i = m.index + m[0].length - 1;
    const from = i + 1;
    for (; i < s.length; i++) { if (s[i] === '(') d++; if (s[i] === ')' && !--d) break; }
    if (m[1] !== 'where') { const top = splitTop(s.slice(from, i)).map((x) => specificity(x.trim())).sort(more).at(-1); top.forEach((n, k) => { sum[k] += n; }); }
    s = `${s.slice(0, m.index)}${s.slice(i + 1)}`;
  }
  const take = (re, k) => { s = s.replace(re, () => { sum[k]++; return ' '; }); };
  take(/\[[^\]]*\]/g, 1);
  take(/::[\w-]+(\([^)]*\))?/g, 2);
  take(/#[\w-]+/g, 0);
  take(/\.[\w-]+/g, 1);
  take(/:[\w-]+(\([^)]*\))?/g, 1);
  take(/[a-z][\w-]*/gi, 2);
  return sum;
}
const valid = (s) => { try { document.createDocumentFragment().querySelector(s); return Boolean(s.trim()); } catch { return false; } };
const PRESETS = [['#nav a', '.menu .link'], ['a:hover', '.link'], [':where(#nav) a', 'a'], ['ul li a', '.link'], [':is(#nav, .menu) a', '.menu .link.big']];
function SpecificityLab() {
  const [sel, setSel] = useState(PRESETS[0]);
  const val = sel.map((s) => (typeof document === 'undefined' || valid(s) ? specificity(s) : null));
  const cmp = val[0] && val[1] ? more(val[0], val[1]) : null;
  return (
    <div className="lab">
      <div className="lab-row">{PRESETS.map((p) => <button key={p[0]} className="lab-btn" onClick={() => setSel(p)}>{p[0]} / {p[1]}</button>)}</div>
      <div className="lab-grid2">
        {[0, 1].map((i) => (
          <div className="lab-card" key={i}>
            <h5>Rule {i + 1}{i === 1 ? ' (later in the file)' : ''}</h5>
            <input className="lab-in" style={{ width: '100%', boxSizing: 'border-box' }} aria-label={`Selector ${i + 1}`} value={sel[i]} spellCheck={false} onChange={(e) => setSel(sel.map((x, k) => (k === i ? e.target.value : x)))} />
            <p style={{ margin: '8px 0 0' }}>{val[i] ? <><span className="lab-stat">{val[i].join(' - ')}</span><br /><small>ids - classes - elements</small></> : 'Not a valid selector'}</p>
          </div>
        ))}
      </div>
      <p className={`lab-note ${cmp === null ? 'warn' : 'ok'}`} aria-live="polite">
        {cmp === null ? 'Type two valid selectors, without commas at the top level.' : cmp === 0 ? 'A tie. Rule 2 wins because it comes later in the file.' : <>Rule <b>{cmp > 0 ? 1 : 2}</b> wins. Compare from the left: the first number that differs decides.</>}
      </p>
    </div>
  );
}

/* ---------- Flex and grid playground ---------- */
const ITEMS = ['Home', 'Shop', 'Customer service', 'Blog', 'Login', 'Help'];
function FlexGridLab() {
  const [mode, setMode] = useState('flex');
  const [o, set] = useState({ dir: 'row', justify: 'flex-start', align: 'stretch', wrap: 'wrap', cols: 'fit', n: 6, w: 100 });
  const up = (k) => (v) => set((x) => ({ ...x, [k]: v }));
  const cols = { fit: 'repeat(auto-fit, minmax(110px, 1fr))', fill: 'repeat(auto-fill, minmax(110px, 1fr))', three: 'repeat(3, minmax(0, 1fr))' }[o.cols];
  const css = mode === 'flex'
    ? { display: 'flex', flexDirection: o.dir, justifyContent: o.justify, alignItems: o.align, flexWrap: o.wrap, gap: 8 }
    : { display: 'grid', gridTemplateColumns: cols, gap: 8 };
  const text = mode === 'flex'
    ? `display: flex;\nflex-direction: ${o.dir};\njustify-content: ${o.justify};\nalign-items: ${o.align};\nflex-wrap: ${o.wrap};\ngap: 8px;`
    : `display: grid;\ngrid-template-columns: ${cols};\ngap: 8px;`;
  return (
    <div className="lab">
      <div className="lab-row"><Seg label="Layout" value={mode} onChange={setMode} options={[['flex', 'Flexbox'], ['grid', 'Grid']]} /></div>
      {mode === 'flex' ? (
        <>
          <div className="lab-row"><Seg label="flex-direction" value={o.dir} onChange={up('dir')} options={['row', 'column']} /><Seg label="flex-wrap" value={o.wrap} onChange={up('wrap')} options={['wrap', 'nowrap']} /></div>
          <div className="lab-row"><Seg label="justify-content" value={o.justify} onChange={up('justify')} options={[['flex-start', 'justify: start'], 'center', 'space-between', ['flex-end', 'end']]} /></div>
          <div className="lab-row"><Seg label="align-items" value={o.align} onChange={up('align')} options={[['stretch', 'align: stretch'], ['flex-start', 'start'], 'center', ['flex-end', 'end']]} /></div>
        </>
      ) : <div className="lab-row"><Seg label="Columns" value={o.cols} onChange={up('cols')} options={[['fit', 'auto-fit'], ['fill', 'auto-fill'], ['three', '3 columns']]} /></div>}
      <div className="csl-ranges">
        <Range label="items" value={o.n} onChange={up('n')} min={1} max={6} unit="" />
        <Range label="container" value={o.w} onChange={up('w')} min={35} max={100} unit="%" />
      </div>
      <div className="csl-stage" style={{ width: `${o.w}%`, minHeight: 170, boxSizing: 'border-box', ...css }}>
        {ITEMS.slice(0, o.n).map((t, i) => <div className="csl-item" key={t} style={{ paddingBlock: 8 + (i % 3) * 6 }}>{t}</div>)}
      </div>
      <pre className="lab-pre">{text}</pre>
      <p className="lab-note">{mode === 'flex' ? 'Each row is calculated on its own, so items in different rows do not line up. Switch to column and watch justify and align swap directions.' : 'The container defines the columns, so everything lines up. Reduce to 2 items and compare auto-fit with auto-fill, then make the container narrower.'}</p>
    </div>
  );
}

/* ---------- SVG vs canvas: the same circle twice ---------- */
function SvgCanvasLab() {
  const [zoom, setZoom] = useState(1);
  const [n, setN] = useState(1);
  const [hover, setHover] = useState(false);
  const cv = useRef(null);
  const dots = Array.from({ length: n }, (_, i) => (n === 1 ? [50, 50, 13] : [8 + ((i * 37) % 85), 8 + ((i * 61) % 85), 4]));
  useEffect(() => {
    const ctx = cv.current.getContext('2d');
    ctx.clearRect(0, 0, 100, 100);
    ctx.fillStyle = '#f5a524';
    dots.forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); });
  });
  return (
    <div className="lab">
      <div className="lab-row"><Seg label="Zoom" value={zoom} onChange={setZoom} options={[[1, '1×'], [3, '3×'], [6, '6×']]} /><Seg label="Circles" value={n} onChange={setN} options={[[1, '1 circle'], [40, '40 circles']]} /></div>
      <div className="lab-grid2">
        <div className="lab-card"><h5>SVG</h5><div className="csl-art"><svg viewBox="0 0 100 100" width="100" height="100" role="img" aria-label="Circles drawn with SVG" style={{ transform: `scale(${zoom})` }}>
          {dots.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={hover && n === 1 ? '#ff3b4e' : '#3f8cff'} onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)} />)}
        </svg></div><p><b>{n}</b> circle element{n > 1 ? 's' : ''} in the DOM</p></div>
        <div className="lab-card"><h5>Canvas (100 × 100 pixels)</h5><div className="csl-art"><canvas ref={cv} width="100" height="100" role="img" aria-label="Circles drawn on a canvas" style={{ width: 100, height: 100, transform: `scale(${zoom})` }} /></div><p><b>0</b> circle elements, only pixels</p></div>
      </div>
      <p className="lab-note">{zoom > 1 ? 'Look at the edges: the SVG is calculated again for the new size, the canvas pixels are only enlarged.' : 'Point at the SVG circle: it changes colour with an ordinary event on the element. The canvas has no element that could react.'}</p>
    </div>
  );
}

/* ---------- Shadow DOM: a real shadow root next to a plain element ---------- */
function ShadowDomLab() {
  const [rule, setRule] = useState(false);
  const [theme, setTheme] = useState('#3f8cff');
  const host = useRef(null);
  const [found, setFound] = useState(1);
  const wrap = useRef(null);
  useEffect(() => {
    const root = host.current.shadowRoot || host.current.attachShadow({ mode: 'open' });
    root.innerHTML = '<style>button{font:inherit;padding:8px 14px;border:0;border-radius:8px;color:#fff;background:var(--accent,gray)}</style><button type="button" class="csl-btn">In the shadow root</button>';
    setFound(wrap.current.querySelectorAll('button').length);
  }, []);
  return (
    <div className="lab">
      <div className="lab-row">
        <label><input type="checkbox" checked={rule} onChange={(e) => setRule(e.target.checked)} /> page rule <code>.csl-btn {'{ background: hotpink }'}</code></label>
        <Seg label="--accent" value={theme} onChange={setTheme} options={[['#3f8cff', '--accent: blue'], ['#0a8f5b', '--accent: green']]} />
      </div>
      {rule && <style>{'.csl-shadow .csl-btn { background: hotpink !important; color: #000 !important; }'}</style>}
      <div className="csl-stage csl-shadow csl-center" ref={wrap} style={{ '--accent': theme, gap: 14, minHeight: 90 }}>
        <button type="button" className="csl-btn">In the page</button>
        <span ref={host} />
      </div>
      <p className="lab-note" aria-live="polite">Both buttons have the class <code>csl-btn</code>. {rule ? 'The page rule reaches only the first one, even with !important.' : 'Switch on the page rule and see which one changes.'} The custom property <code>--accent</code> reaches both. <code>querySelectorAll('button')</code> on this area finds <b>{found}</b>.</p>
    </div>
  );
}

export const CSS_LABS = { boxModel: BoxModelLab, position: PositionLab, specificity: SpecificityLab, flexGrid: FlexGridLab, svgCanvas: SvgCanvasLab, shadowDom: ShadowDomLab };
