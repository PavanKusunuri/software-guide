import ThemeToggle from './components/ThemeToggle.jsx';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Home from './components/Home.jsx';
import Footer from './components/Footer.jsx';
import NetflixLab from './NetflixLab.jsx';
import WhatsAppLab from './whatsapp/Lab.jsx';
import PhonePeLab from './phonepe/Lab.jsx';
import BookingLab from './booking/Lab.jsx';
import UberLab from './uber/Lab.jsx';
import YouTubeLab from './youtube/Lab.jsx';
import InstagramLab from './instagram/Lab.jsx';
import UrlShortenerLab from './urlshort/Lab.jsx';
import IncidentLab from './incidents/Lab.jsx';
import DefenseLab from './defense/Lab.jsx';
import Study from './studies/Study.jsx';
import { STUDIES } from './studies/index.js';
import Playbook from './playbook/Playbook.jsx';
import AwsGuide from './aws/AwsGuide.jsx';
import Architectures from './arch/Architectures.jsx';
import Systems from './systems/Systems.jsx';
import DesignPatterns from './patterns/DesignPatterns.jsx';
import Security from './security/Security.jsx';
import Frontend from './frontend/Frontend.jsx';
import Learn from './learn/Learn.jsx';
import { TRACKS } from './learn/tracks.js';
import DevStack, { Python, Django, DjangoRest, FastApi, Pytest, RestApi, GraphQl, DockerSection, CiCd } from './devstack/DevStack.jsx';
import GitCICD from './gitcicd/GitCICD.jsx';
import JsPrep from './jsprep/JsPrep.jsx';
import SqlLab from './sql/Sql.jsx';
import SqlCourse from './sqlcourse/SqlGuide.jsx';
import Interview from './interview/Interview.jsx';
import InterviewQa from './interviewqa/Interview.jsx';
import RealTime from './realtime/RealTime.jsx';
import ReactDive from './reactdive/ReactDive.jsx';
import JsLab from './jslab/JsLab.jsx';
import NodeLab from './nodelab/NodeLab.jsx';
import Problems from './problems/Problems.jsx';
import Lld from './lld/Lld.jsx';
import Practice from './practice/Practice.jsx';
import Progress from './site/Progress.jsx';
import CheatSheet from './site/CheatSheet.jsx';
import About from './site/About.jsx';
import { LESSON_PAGES } from './lessons/pages.jsx';
import JsMethods from './jsmethods/JsMethods.jsx';
import NodeGuide from './node/NodeGuide.jsx';
import Navbar from './nav/Navbar.jsx';
import SectionBar from './nav/SectionBar.jsx';
import SearchPalette from './nav/SearchPalette.jsx';
import { NavContext } from './nav/NavContext.jsx';
import { hrefFor, readRoute, canonicalise } from './nav/routes.js';
import { applyMeta } from './nav/meta.js';
import './nav/nav.css';

const JsCore = lazy(() => import('./js/JsGuide.jsx'));
/* Code Lab (JS & Python methods, Python types, OOP) is one lazy chunk shared by four sections. */
const CodeLab = lazy(() => import('./codelab/CodeLab.jsx'));
const withCodeLab = (ep) => function CodeLabPage() { return <Suspense fallback={<p className="section">Loading…</p>}><CodeLab ep={ep} /></Suspense>; };
const withJs = (part) => function JsPage() { return <Suspense fallback={<p className="section">Loading…</p>}><JsCore part={part} /></Suspense>; };

export const PAGES = {
  ...Object.fromEntries(STUDIES.map((s) => [s.id, () => <Study study={s} />])),
  interview: Interview,
  qa: InterviewQa,
  realtime: RealTime,
  react: ReactDive,
  jslab: JsLab,
  nodelab: NodeLab,
  problems: Problems,
  lld: Lld,
  practice: Practice,
  progress: Progress, cheatsheet: CheatSheet, about: About,
  ...LESSON_PAGES,
  ...Object.fromEntries(TRACKS.map((t) => [t.ep, () => <Learn track={t} />])),
  js: withJs('core'), jsmethods: JsMethods, jsall: withCodeLab('jsall'), pymethods: withCodeLab('pymethods'), pytypes: withCodeLab('pytypes'), oop: withCodeLab('oop'), jses: withJs('es'),
  playbook: Playbook, arch: Architectures, systems: Systems, node: NodeGuide, aws: AwsGuide, patterns: DesignPatterns, security: Security, fesd: Frontend, devstack: DevStack, python: Python, django: Django, drf: DjangoRest, fastapi: FastApi, pytest: Pytest, restapi: RestApi, graphql: GraphQl, docker: DockerSection, cicd: CiCd, gitcicd: GitCICD, jsprep: JsPrep, sql: SqlLab, sqlcourse: SqlCourse,
  netflix: NetflixLab, whatsapp: WhatsAppLab, phonepe: PhonePeLab, booking: BookingLab, uber: UberLab, youtube: YouTubeLab, instagram: InstagramLab, urlshort: UrlShortenerLab, incidents: IncidentLab, defense: DefenseLab,
};

const toTop = () => { try { window.scrollTo({ top: 0, behavior: 'instant' }); } catch { window.scrollTo(0, 0); } };

export default function App() {
  const [route, setRoute] = useState(readRoute);
  const [nonce, setNonce] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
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

  useEffect(() => { canonicalise(); }, []);
  useEffect(() => { applyMeta(route.ep, route.item); }, [route.ep, route.item]);
  useEffect(() => {
    const sync = () => { const r = readRoute(); applyMeta(r.ep, r.item); };
    window.addEventListener('sl:url', sync);
    return () => window.removeEventListener('sl:url', sync);
  }, []);

  const ctx = useMemo(() => ({ go, openSearch: () => setSearchOpen(true) }), [go]);
  const Page = PAGES[route.ep];

  return (
    <NavContext.Provider value={ctx}>
      <div className="app">
        <ThemeToggle />
        <a className="skip" href="#main">Skip to content</a>
        <Navbar ep={route.ep} openSearch={ctx.openSearch} />
        <SectionBar ep={route.ep} />
        <main id="main">
          {Page ? <Page key={`${route.ep}:${route.item || ''}:${nonce}`} /> : <Home key="home" />}
        </main>
        <Footer />
        <SearchPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
      </div>
    </NavContext.Provider>
  );
}
