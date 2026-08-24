import { useEffect, useState } from 'react';
import { isCoarsePointer } from '../lib/util';

/** True on touch-primary devices; used to switch a few interactions to tap-friendly variants. */
export function useIsCoarsePointer(): boolean {
  const [coarse, setCoarse] = useState(isCoarsePointer);
  useEffect(() => {
    const mq = window.matchMedia('(pointer:coarse)');
    const update = () => setCoarse(isCoarsePointer());
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return coarse;
}
