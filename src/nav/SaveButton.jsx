import { pageKey, toggleBookmark } from './store.js';
import { useSaved, useUrlItem } from './useStore.js';
import { track } from '../analytics.js';

/* Bookmarks the page, or the lesson open on it. */
export default function SaveButton({ ep }) {
  const key = pageKey(ep, useUrlItem(ep));
  const on = useSaved().bookmarks.includes(key);
  const toggle = () => { if (toggleBookmark(key)) track('bookmark_add', { section: ep }); };
  return (
    <button type="button" className={`sb-save ${on ? 'on' : ''}`} aria-pressed={on} onClick={toggle} title={on ? 'Remove from saved' : 'Save for later'}>
      <span aria-hidden="true">{on ? '★' : '☆'}</span> {on ? 'Saved' : 'Save'}
    </button>
  );
}
