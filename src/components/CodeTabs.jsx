import { useState } from 'react';

/* Code block with an optional JavaScript / Python switch.
   code = { title, src, py?, lang? }. The reader's language choice is remembered across pages. */
const KEY = 'dp-lang';

function readLang() {
  try { return localStorage.getItem(KEY) === 'py' ? 'py' : 'js'; } catch { return 'js'; }
}

export default function CodeTabs({ code }) {
  const [copied, setCopied] = useState(false);
  const [pref, setPref] = useState(readLang);
  const lang = code.py ? pref : 'js';
  const src = lang === 'py' ? code.py : code.src;
  const pick = (l) => {
    setPref(l);
    try { localStorage.setItem(KEY, l); } catch { /* ignore */ }
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(src); setCopied(true); setTimeout(() => setCopied(false), 1400); } catch { /* ignore */ }
  };
  return (
    <div className="pbl-code">
      <div className="pbl-code-head">
        <span>{code.title}</span>
        {code.py ? (
          <div className="dp-lang" role="tablist" aria-label="Language">
            <button role="tab" aria-selected={lang === 'js'} className={lang === 'js' ? 'on' : ''} onClick={() => pick('js')}>JavaScript</button>
            <button role="tab" aria-selected={lang === 'py'} className={lang === 'py' ? 'on' : ''} onClick={() => pick('py')}>Python</button>
          </div>
        ) : <em>{code.lang ?? 'js'}</em>}
        <button className="dp-copy" onClick={copy}>{copied ? '✓ copied' : 'Copy'}</button>
      </div>
      <pre><code>{src}</code></pre>
    </div>
  );
}
