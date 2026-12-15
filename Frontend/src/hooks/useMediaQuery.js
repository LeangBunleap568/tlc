import { useEffect, useState } from 'react';

function getMatch(query) {
  return typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query).matches : false;
}

export default function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => getMatch(query));

  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const list = window.matchMedia(query);

    const update = () => setMatches(list.matches);
    update();
    list.addEventListener('change', update);
    return () => list.removeEventListener('change', update);
  }, [query]);

  return matches;
}
