/**
 * Registry of "forget everything you hold in memory" callbacks for hiring-data services.
 *
 * Phase 0 containment. The legacy hiring services (positions, candidates, interviews, ...) are
 * browser singletons that load unscoped data. When the signed-in user or the selected
 * organization changes, or on sign-out, whatever they hold in memory must be dropped.
 *
 * Contract for a registered resetter:
 * - It clears IN-MEMORY state only. It must NOT delete, rewrite or migrate localStorage or
 *   IndexedDB: legacy data is preserved until an explicit retirement decision.
 * - It must not throw (failures are swallowed so one service cannot block the others).
 *
 * Epoch: every reset increments a counter. Anything that awaits (a service method, a component
 * handler) captures the epoch before it starts and checks it again afterwards, so a result that
 * belongs to a previous user/organization scope can be discarded instead of written into the new one.
 *
 * This module deliberately imports nothing, so registering never forces a service to load.
 */

type Resetter = () => void;

const resetters = new Set<Resetter>();
let epoch = 0;

/** Identifies the current scope generation. It changes on every {@link resetHiringState}. */
export function getHiringStateEpoch(): number {
  return epoch;
}

/** `true` while no reset has happened since `capturedEpoch` was read. */
export function isHiringStateEpochCurrent(capturedEpoch: number): boolean {
  return capturedEpoch === epoch;
}

/** Register a resetter. Returns an unregister function. */
export function registerHiringStateResetter(resetter: Resetter): () => void {
  resetters.add(resetter);
  return () => {
    resetters.delete(resetter);
  };
}

/** Run every registered resetter. Safe to call repeatedly. */
export function resetHiringState(): void {
  epoch += 1;
  resetters.forEach((resetter) => {
    try {
      resetter();
    } catch {
      // Deliberately silent: never log service contents, and never let one failure skip the rest.
    }
  });
}
