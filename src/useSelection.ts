import { useCallback, useEffect, useState } from 'react';
import { formatHash, parseHash, type Selection } from './hashState';

const MARK = 'pain-map';

/** Selection state mirrored in the URL hash; each change is a history entry. */
export function useSelection(isValid: (sel: Selection) => Selection) {
  const read = useCallback(() => isValid(parseHash(window.location.hash)), [isValid]);
  const [sel, setSel] = useState<Selection>(read);

  useEffect(() => {
    const onChange = () => setSel(read());
    window.addEventListener('popstate', onChange);
    window.addEventListener('hashchange', onChange);
    return () => {
      window.removeEventListener('popstate', onChange);
      window.removeEventListener('hashchange', onChange);
    };
  }, [read]);

  const go = useCallback((next: Selection) => {
    const hash = formatHash(next);
    if (hash === window.location.hash) return;
    history.pushState({ [MARK]: true }, '', hash || window.location.pathname + window.location.search);
    setSel(next);
  }, []);

  /** Step back within the app if we can, otherwise replace with the given selection. */
  const back = useCallback((fallback: Selection) => {
    if (history.state && (history.state as Record<string, unknown>)[MARK]) {
      history.back();
    } else {
      history.replaceState(null, '', formatHash(fallback) || window.location.pathname + window.location.search);
      setSel(fallback);
    }
  }, []);

  return [sel, go, back] as const;
}
