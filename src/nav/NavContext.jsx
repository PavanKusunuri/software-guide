import { createContext, useContext } from 'react';
import { hrefFor } from './routes.js';

export const NavContext = createContext({ go: () => {}, openSearch: () => {}, preload: () => {} });
export const useNav = () => useContext(NavContext);

/* A real <a href> so middle-click / copy-link / open-in-new-tab work, while a normal click navigates in-app. */
export function Link({ ep, item, className, children, onClick, ...rest }) {
  const { go, preload } = useNav();
  const early = () => preload?.(ep);
  const href = hrefFor(ep, item);
  const handle = (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    go(ep, item);
    if (onClick) onClick(e);
  };
  return <a href={href} className={className} onClick={handle} onPointerEnter={early} onFocus={early} {...rest}>{children}</a>;
}
