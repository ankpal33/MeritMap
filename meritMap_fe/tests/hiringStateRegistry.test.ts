import { describe, expect, it, vi } from 'vitest';
import { registerHiringStateResetter, resetHiringState } from '../src/services/hiringStateRegistry';

describe('hiringStateRegistry', () => {
  it('runs every registered resetter', () => {
    const a = vi.fn();
    const b = vi.fn();
    const offA = registerHiringStateResetter(a);
    const offB = registerHiringStateResetter(b);

    resetHiringState();

    expect(a).toHaveBeenCalledTimes(1);
    expect(b).toHaveBeenCalledTimes(1);
    offA();
    offB();
  });

  it('stops calling a resetter after it is unregistered', () => {
    const a = vi.fn();
    const off = registerHiringStateResetter(a);
    off();

    resetHiringState();

    expect(a).not.toHaveBeenCalled();
  });

  it('keeps running the remaining resetters when one throws, without surfacing the error', () => {
    const boom = vi.fn(() => {
      throw new Error('sensitive-looking detail');
    });
    const after = vi.fn();
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const offBoom = registerHiringStateResetter(boom);
    const offAfter = registerHiringStateResetter(after);

    expect(() => resetHiringState()).not.toThrow();

    expect(after).toHaveBeenCalledTimes(1);
    expect(consoleSpy).not.toHaveBeenCalled();
    offBoom();
    offAfter();
  });
});

describe('hiringStateRegistry epoch', () => {
  it('changes on every reset so late async work can detect a scope change', async () => {
    const { getHiringStateEpoch, isHiringStateEpochCurrent } = await import(
      '../src/services/hiringStateRegistry'
    );
    const captured = getHiringStateEpoch();
    expect(isHiringStateEpochCurrent(captured)).toBe(true);

    resetHiringState();

    expect(isHiringStateEpochCurrent(captured)).toBe(false);
    expect(isHiringStateEpochCurrent(getHiringStateEpoch())).toBe(true);
  });
});
