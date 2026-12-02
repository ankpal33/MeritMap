import { useRef } from 'react';
import { getHiringStateEpoch, isHiringStateEpochCurrent } from '../services/hiringStateRegistry';

/**
 * For asynchronous work started by a component under `<HiringScopeGate>`.
 *
 * Returns a stable function that is `true` only while the user/organization scope this component
 * was mounted in is still the current one. Check it after every `await` before applying a result:
 *
 *   const isCurrent = useIsHiringScopeCurrent();
 *   const result = await somethingSlow();
 *   if (!isCurrent()) return; // belongs to a previous scope: discard
 *
 * The gate remounts its children on a scope change, so a component's captured scope is never the
 * new one.
 */
export function useIsHiringScopeCurrent(): () => boolean {
  const mountedEpoch = useRef<number | null>(null);
  if (mountedEpoch.current === null) mountedEpoch.current = getHiringStateEpoch();
  const ref = useRef(() => isHiringStateEpochCurrent(mountedEpoch.current as number));
  return ref.current;
}
