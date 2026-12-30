import { useEffect, useState } from 'react';
import PageLoader from '../components/PageLoader.jsx';

/* A file can be missing when a new version was deployed while this tab was open. Reloading gets the new version.
   At most once a minute, and never offline, so it cannot loop. Returns false when it did not reload. */
export function reloadOnce() {
  if (!navigator.onLine) return false;
  try {
    if (Date.now() - Number(sessionStorage.getItem('scalelab.reloaded') || 0) < 60000) return false;
    sessionStorage.setItem('scalelab.reloaded', String(Date.now()));
  } catch { return false; }
  location.reload();
  return true;
}

/* A section that downloads its own code the first time it is needed. `loaders` are plain `() => import('…')` functions
   (scripts/prerender.mjs reads the file names from them); `pick` turns the loaded modules into the component.
   `preload()` starts the download early; once it has finished, the page renders at once with no loading state. */
export function lazyPage(loaders, pick = (m) => m.default) {
  let Loaded = null;
  let pending = null;
  const preload = () => {
    pending ||= Promise.all(loaders.map((load) => load()))
      .then((mods) => { Loaded = pick(...mods); })
      .catch((e) => { pending = null; throw e; });
    return pending;
  };

  function Page({ section }) {
    const [failed, setFailed] = useState(false);
    const [, setReady] = useState(false);
    useEffect(() => {
      if (Loaded) return undefined;
      let on = true;
      preload().then(() => on && setReady(true), () => { if (on && !reloadOnce()) setFailed(true); });
      return () => { on = false; };
    }, []);
    if (Loaded) return <Loaded />;
    return (
      <section className="section page-wait" role="status">
        {failed
          ? <><h2>This page could not be loaded</h2><p>Check your connection, then try again.</p><button className="btn primary" onClick={() => location.reload()}>Try again</button></>
          : <PageLoader icon={section?.icon} name={section?.short} />}
      </section>
    );
  }
  Page.preload = preload;
  Page.loaders = loaders;
  return Page;
}
