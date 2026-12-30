/* One entry per section. Each section is its own download, fetched when it is opened (or when its link is hovered). */
import { lazyPage } from './nav/lazyPage.jsx';

/* Sections that share one component: load it together with the data for this section only. */
const withProps = (Component, props) => function Section() { return <Component {...props} />; };
const page = (load) => lazyPage([load]);
const study = (load) => lazyPage([() => import('./studies/Study.jsx'), load], ({ default: Study }, { default: data }) => withProps(Study, { study: data }));
const track = (load) => lazyPage([() => import('./learn/Learn.jsx'), load], ({ default: Learn }, { default: data }) => withProps(Learn, { track: data }));
const lessons = (id) => lazyPage([() => import('./lessons/LessonSection.jsx'), () => import('./lessons/defs.js')], ({ default: LessonSection }, { DEFS }) => withProps(LessonSection, { def: DEFS[id] }));
const js = (part) => lazyPage([() => import('./js/JsGuide.jsx')], ({ default: JsGuide }) => withProps(JsGuide, { part: part }));
const codeLab = (ep) => lazyPage([() => import('./codelab/CodeLab.jsx')], ({ default: CodeLab }) => withProps(CodeLab, { ep: ep }));
const dev = (name) => lazyPage([() => import('./devstack/DevStack.jsx')], (m) => m[name]);

export const PAGES = {
  labs: page(() => import('./labs/Labs.jsx')),
  basics: page(() => import('./basics/Basics.jsx')),
  checkout: study(() => import('./studies/cases/checkout.js')),
  flashsale: study(() => import('./studies/cases/flashsale.js')),
  rail: study(() => import('./studies/cases/rail.js')),
  livematch: study(() => import('./studies/cases/livematch.js')),

  interview: page(() => import('./interview/Interview.jsx')),
  qa: page(() => import('./interviewqa/Interview.jsx')),
  realtime: page(() => import('./realtime/RealTime.jsx')),
  feqa: page(() => import('./feqa/FeQa.jsx')),
  practice: page(() => import('./practice/Practice.jsx')),
  problems: page(() => import('./problems/Problems.jsx')),
  library: page(() => import('./library/Library.jsx')),
  lld: page(() => import('./lld/Lld.jsx')),
  progress: page(() => import('./site/Progress.jsx')),
  cheatsheet: page(() => import('./site/CheatSheet.jsx')),
  about: page(() => import('./site/About.jsx')),

  behavioral: lessons('behavioral'),
  cs: lessons('cs'),
  frontend: lessons('frontend'),
  career: lessons('career'),
  foundations: lessons('foundations'),

  'dev-css': track(() => import('./learn/tracks/css.js')),
  'dev-js': track(() => import('./learn/tracks/js.js')),
  'dev-ts': track(() => import('./learn/tracks/ts.js')),
  'dev-react': track(() => import('./learn/tracks/react.js')),
  'dev-next': track(() => import('./learn/tracks/next.js')),
  'dev-node': track(() => import('./learn/tracks/node.js')),
  'dev-nest': track(() => import('./learn/tracks/nest.js')),
  'dev-sql': track(() => import('./learn/tracks/sql.js')),
  'dev-mongo': track(() => import('./learn/tracks/mongo.js')),

  js: js('core'),
  jses: js('es'),
  jsall: codeLab('jsall'),
  pymethods: codeLab('pymethods'),
  pytypes: codeLab('pytypes'),
  oop: codeLab('oop'),
  jsmethods: page(() => import('./jsmethods/JsMethods.jsx')),
  jsprep: page(() => import('./jsprep/JsPrep.jsx')),
  jslab: page(() => import('./jslab/JsLab.jsx')),
  react: page(() => import('./reactdive/ReactDive.jsx')),
  reactbuild: page(() => import('./reactbuild/ReactBuild.jsx')),
  nodelab: page(() => import('./nodelab/NodeLab.jsx')),
  node: page(() => import('./node/NodeGuide.jsx')),
  fesd: page(() => import('./frontend/Frontend.jsx')),

  playbook: page(() => import('./playbook/Playbook.jsx')),
  arch: page(() => import('./arch/Architectures.jsx')),
  systems: page(() => import('./systems/Systems.jsx')),
  aws: page(() => import('./aws/AwsGuide.jsx')),
  patterns: page(() => import('./patterns/DesignPatterns.jsx')),
  fullstack: page(() => import('./fullstack/FullStack.jsx')),
  security: page(() => import('./security/Security.jsx')),
  sql: page(() => import('./sql/Sql.jsx')),
  sqlcourse: page(() => import('./sqlcourse/SqlGuide.jsx')),
  gitcicd: page(() => import('./gitcicd/GitCICD.jsx')),

  devstack: dev('default'),
  python: dev('Python'),
  django: dev('Django'),
  drf: dev('DjangoRest'),
  fastapi: dev('FastApi'),
  pytest: dev('Pytest'),
  restapi: dev('RestApi'),
  graphql: dev('GraphQl'),
  docker: dev('DockerSection'),
  cicd: dev('CiCd'),

  netflix: page(() => import('./NetflixLab.jsx')),
  whatsapp: page(() => import('./whatsapp/Lab.jsx')),
  phonepe: page(() => import('./phonepe/Lab.jsx')),
  booking: page(() => import('./booking/Lab.jsx')),
  uber: page(() => import('./uber/Lab.jsx')),
  youtube: page(() => import('./youtube/Lab.jsx')),
  instagram: page(() => import('./instagram/Lab.jsx')),
  hotstar: page(() => import('./cases/hotstar/index.jsx')),
  amazon: page(() => import('./cases/amazon/index.jsx')),
  spotify: page(() => import('./cases/spotify/index.jsx')),
  discord: page(() => import('./cases/discord/index.jsx')),
  dropbox: page(() => import('./cases/dropbox/index.jsx')),
  chatgpt: page(() => import('./cases/chatgpt/index.jsx')),
  swiggy: page(() => import('./cases/swiggy/index.jsx')),
  zerodha: page(() => import('./cases/zerodha/index.jsx')),
  dream11: page(() => import('./cases/dream11/index.jsx')),
  aadhaar: page(() => import('./cases/aadhaar/index.jsx')),
  casestudies: page(() => import('./cases/Overview.jsx')),
  urlshort: page(() => import('./urlshort/Lab.jsx')),
  incidents: page(() => import('./incidents/Lab.jsx')),
  defense: page(() => import('./defense/Lab.jsx')),
};

/* Starts downloading a section in the background. Errors are ignored here; the page reports them if it is opened. */
export const preloadPage = (ep) => PAGES[ep]?.preload().catch(() => {});
