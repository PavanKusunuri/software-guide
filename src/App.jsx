import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Home from './components/Home.jsx';
import Footer from './components/Footer.jsx';
import Navbar from './nav/Navbar.jsx';
import SectionBar from './nav/SectionBar.jsx';
import LessonLinks from './nav/LessonLinks.jsx';
import { NavContext } from './nav/NavContext.jsx';
import { SECTIONS, CASE_IDS, hrefFor, readRoute, canonicalise } from './nav/routes.js';
import { applyMeta } from './nav/meta.js';
import { PAGES, preloadPage } from './pages.jsx';
import { reloadOnce } from './nav/lazyPage.jsx';
import './nav/nav.css';

const loadSearch = () => import('./nav/SearchPalette.jsx');
const loadWords = () => import('./basics/GlossaryLayer.jsx');
const CaseWords = lazy(() => import('./basics/CaseWords.jsx').catch(() => ({ default: () => null })));

const toTop = () => { try { window.scrollTo({ top: 0, behavior: 'instant' }); } catch { window.scrollTo(0, 0); } };

export default function App() {
  const [route, setRoute] = useState(readRoute);
  const [nonce, setNonce] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [Search, setSearch] = useState(null);
  const [Words, setWords] = useState(null);
  const cur = useRef(route);
  cur.current = route;

  /* Navigate to a section (and optionally a specific item inside it), keeping browser history usable. */
  const go = useCallback((ep, item = null) => {
    const here = cur.current;
    if (!item && ep === here.ep) { toTop(); return; }
    try { history.pushState(null, '', hrefFor(ep, item)); } catch { /* ignore */ }
    setRoute({ ep, item });
    setNonce((n) => n + 1);
    if (!item) toTop();
  }, []);

  useEffect(() => {
    const onPop = () => { setRoute(readRoute()); setNonce((n) => n + 1); };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  /* Ctrl/⌘+K or "/" opens search. */
  useEffect(() => {
    const onKey = (e) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) { e.preventDefault(); setSearchOpen((o) => !o); }
      else if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); setSearchOpen(true); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /* The search box and its index download the first time search opens. */
  useEffect(() => {
    if (!searchOpen || Search) return;
    loadSearch().then((m) => setSearch(() => m.default), () => { if (!reloadOnce()) setSearchOpen(false); });
  }, [searchOpen, Search]);

  useEffect(() => { loadWords().then((m) => setWords(() => m.default), () => {}); }, []);

  useEffect(() => { canonicalise(); }, []);
  useEffect(() => { window.dispatchEvent(new Event('sl:route')); }, [route.ep, route.item]);
  /* Read the URL, not `route`: a section may already have replaced it with its first lesson. */
  useEffect(() => { const r = readRoute(); applyMeta(r.ep, r.item); }, [route.ep, route.item]);
  useEffect(() => {
    const sync = () => { const r = readRoute(); applyMeta(r.ep, r.item); };
    window.addEventListener('sl:url', sync);
    return () => window.removeEventListener('sl:url', sync);
  }, []);

  const ctx = useMemo(() => ({ go, openSearch: () => setSearchOpen(true), preload: preloadPage }), [go]);
  const Page = PAGES[route.ep];

  return (
    <NavContext.Provider value={ctx}>
      <div className="app">
        <a className="skip" href="#main">Skip to content</a>
        <Navbar ep={route.ep} openSearch={ctx.openSearch} />
        <SectionBar ep={route.ep} />
        <main id="main">
          {CASE_IDS.includes(route.ep) && <Suspense fallback={null}><CaseWords key={route.ep} id={route.ep} /></Suspense>}
          {Page ? <Page key={`${route.ep}:${route.item || ''}:${nonce}`} section={SECTIONS[route.ep]} /> : <Home key="home" />}
          {Page && <LessonLinks ep={route.ep} />}
        </main>
        <Footer />
        {Words && <Words button={route.ep !== 'home'} />}
        {searchOpen && (Search ? <Search open onClose={() => setSearchOpen(false)} /> : <div className="sp-back"><div className="sp" role="status"><p className="sp-empty page-wait-msg">Loading search…</p></div></div>)}
      </div>
    </NavContext.Provider>
  );
}
