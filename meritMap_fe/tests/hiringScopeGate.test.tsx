import React, { useState } from 'react';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type Org = { id: string };
const authState: { user: { id: string } | null; loading: boolean } = {
  user: { id: 'user-a' },
  loading: false,
};
const orgState: {
  selectedOrganization: Org | null;
  status: 'idle' | 'loading' | 'ready' | 'error';
} = { selectedOrganization: { id: 'org-1' }, status: 'ready' };

vi.mock('../src/auth/useAuth', () => ({ useAuth: () => authState }));
vi.mock('../src/organization/useOrganizations', () => ({ useOrganizations: () => orgState }));

import { HiringScopeGate } from '../src/auth/HiringScopeGate';
import { useIsHiringScopeCurrent } from '../src/auth/useIsHiringScopeCurrent';
import { registerHiringStateResetter } from '../src/services/hiringStateRegistry';

/**
 * Stand-in for a legacy singleton service: holds the "previous scope's" data until the registry
 * resets it, exactly like the real services (clearInMemoryState via registerHiringStateResetter).
 */
class FakeService {
  public rows: string[] = [];
  constructor() {
    registerHiringStateResetter(() => {
      this.rows = [];
    });
  }
}

let service: FakeService;
let renderReads: Array<{ scope: string; rows: string[] }>;

function setScope(
  userId: string | null,
  orgId: string | null,
  status: 'ready' | 'loading' = 'ready',
): void {
  authState.user = userId === null ? null : { id: userId };
  orgState.selectedOrganization = orgId === null ? null : { id: orgId };
  orgState.status = status;
}

/** Reads the service in its RENDER BODY (the dangerous pattern in CandidateDetailPage etc.). */
const RenderBodyReader: React.FC = () => {
  renderReads.push({
    scope: `${authState.user?.id}:${orgState.selectedOrganization?.id}`,
    rows: [...service.rows],
  });
  return <div data-testid="reader">child</div>;
};

const LocalStateChild: React.FC = () => {
  const [count, setCount] = useState(0);
  return (
    <button type="button" onClick={() => setCount((c) => c + 1)}>
      count:{count}
    </button>
  );
};

function renderGate(children: React.ReactNode) {
  return render(<HiringScopeGate>{children}</HiringScopeGate>);
}

describe('HiringScopeGate', () => {
  beforeEach(() => {
    setScope('user-a', 'org-1');
    authState.loading = false;
    service = new FakeService();
    service.rows = ['org1-secret-record'];
    renderReads = [];
  });

  afterEach(cleanup);

  it('never lets a child read the previous organization’s data after an organization switch', () => {
    const { rerender } = renderGate(<RenderBodyReader />);
    // Simulate org-1 data being loaded by the screen under org-1.
    service.rows = ['org1-secret-record'];
    renderReads.length = 0;

    setScope('user-a', 'org-2');
    rerender(<HiringScopeGate><RenderBodyReader /></HiringScopeGate>);

    const underNewScope = renderReads.filter((r) => r.scope === 'user-a:org-2');
    expect(underNewScope.length).toBeGreaterThan(0);
    underNewScope.forEach((read) => expect(read.rows).toEqual([]));
    expect(renderReads.some((r) => r.rows.includes('org1-secret-record'))).toBe(false);
  });

  it('never lets a child read the previous user’s data after a user switch', () => {
    const { rerender } = renderGate(<RenderBodyReader />);
    service.rows = ['userA-secret-record'];
    renderReads.length = 0;

    setScope('user-b', 'org-9');
    rerender(<HiringScopeGate><RenderBodyReader /></HiringScopeGate>);

    const underNewScope = renderReads.filter((r) => r.scope === 'user-b:org-9');
    expect(underNewScope.length).toBeGreaterThan(0);
    underNewScope.forEach((read) => expect(read.rows).toEqual([]));
    expect(renderReads.some((r) => r.rows.includes('userA-secret-record'))).toBe(false);
  });

  it('discards component-local state when the scope changes', () => {
    const { rerender } = renderGate(<LocalStateChild />);
    act(() => screen.getByRole('button').click());
    expect(screen.getByRole('button').textContent).toBe('count:1');

    setScope('user-a', 'org-2');
    rerender(<HiringScopeGate><LocalStateChild /></HiringScopeGate>);

    expect(screen.getByRole('button').textContent).toBe('count:0');
  });

  describe('scope key: the routed subtree remounts on a scope change', () => {
    /**
     * Counts real mounts/unmounts of a child, and holds local state. If the scope key were removed,
     * React would REUSE the existing boundary instance: no unmount, no new mount, local state kept,
     * and children would render under the new scope before the reset ran.
     */
    let mounts: number;
    let unmounts: number;

    const Probe: React.FC = () => {
      const [count, setCount] = useState(0);
      React.useEffect(() => {
        mounts += 1;
        return () => {
          unmounts += 1;
        };
      }, []);
      return (
        <button type="button" onClick={() => setCount((c) => c + 1)}>
          local:{count}
        </button>
      );
    };

    const renderProbe = () => render(<HiringScopeGate><Probe /></HiringScopeGate>);
    const probeText = () => screen.getByRole('button').textContent;

    beforeEach(() => {
      mounts = 0;
      unmounts = 0;
    });

    it.each([
      ['organizationId', () => setScope('user-a', 'org-2')],
      ['userId', () => setScope('user-b', 'org-1')],
      ['both userId and organizationId', () => setScope('user-b', 'org-2')],
    ] as const)('remounts the child and discards its local state when %s changes', (_what, change) => {
      const { rerender } = renderProbe();
      act(() => screen.getByRole('button').click());
      act(() => screen.getByRole('button').click());
      expect(probeText()).toBe('local:2');
      expect(mounts).toBe(1);
      expect(unmounts).toBe(0);

      change();
      rerender(<HiringScopeGate><Probe /></HiringScopeGate>);

      // A genuinely NEW child instance: the old one was unmounted and a fresh one mounted.
      expect(unmounts).toBe(1);
      expect(mounts).toBe(2);
      expect(probeText()).toBe('local:0');
    });

    it('does not remount the child while the scope is unchanged', () => {
      const { rerender } = renderProbe();
      act(() => screen.getByRole('button').click());

      authState.user = { id: 'user-a' };
      orgState.selectedOrganization = { id: 'org-1' };
      rerender(<HiringScopeGate><Probe /></HiringScopeGate>);

      expect(mounts).toBe(1);
      expect(unmounts).toBe(0);
      expect(probeText()).toBe('local:1');
    });

    it('does not leave the old subtree mounted at any point under the new scope', () => {
      const seen: string[] = [];
      const Tracker: React.FC = () => {
        seen.push(`${authState.user?.id}:${orgState.selectedOrganization?.id}:${service.rows.length}`);
        return <div data-testid="tracker" />;
      };
      const { rerender } = render(<HiringScopeGate><Tracker /></HiringScopeGate>);
      service.rows = ['org1-secret-record'];
      seen.length = 0;

      setScope('user-a', 'org-2');
      rerender(<HiringScopeGate><Tracker /></HiringScopeGate>);

      // Every render of the child under org-2 saw an already-reset service (0 rows).
      expect(seen.filter((entry) => entry.startsWith('user-a:org-2'))).not.toHaveLength(0);
      seen
        .filter((entry) => entry.startsWith('user-a:org-2'))
        .forEach((entry) => expect(entry.endsWith(':0')).toBe(true));
    });
  });

  it('does not reset or remount on an unrelated re-render or a token refresh', () => {
    const reset = vi.fn();
    const off = registerHiringStateResetter(reset);
    const { rerender } = renderGate(<LocalStateChild />);
    act(() => screen.getByRole('button').click());
    reset.mockClear();

    // A token refresh swaps the session/user OBJECT but keeps the same ids.
    authState.user = { id: 'user-a' };
    orgState.selectedOrganization = { id: 'org-1' };
    rerender(<HiringScopeGate><LocalStateChild /></HiringScopeGate>);
    rerender(<HiringScopeGate><LocalStateChild /></HiringScopeGate>);

    expect(reset).not.toHaveBeenCalled();
    expect(screen.getByRole('button').textContent).toBe('count:1');
    off();
  });

  describe('unresolved scope never exposes children', () => {
    const cases: ReadonlyArray<[string, () => void]> = [
      ['auth is still loading', () => { setScope('user-a', 'org-1', 'ready'); authState.loading = true; }],
      ['no user (signed out)', () => setScope(null, null, 'ready')],
      ['organizations are loading, nothing selected', () => setScope('user-a', null, 'loading')],
      ['organization request failed, nothing selected', () => {
        setScope('user-a', null, 'ready');
        orgState.status = 'error';
      }],
    ];

    it.each(cases)('%s', (_name, arrange) => {
      arrange();

      renderGate(<RenderBodyReader />);

      expect(screen.queryByTestId('reader')).toBeNull();
      expect(renderReads).toEqual([]);
    });

    it('hides children again when the selection becomes temporarily null mid-session', () => {
      const { rerender } = renderGate(<RenderBodyReader />);
      expect(screen.queryByTestId('reader')).not.toBeNull();
      renderReads.length = 0;

      setScope('user-a', null, 'loading');
      rerender(<HiringScopeGate><RenderBodyReader /></HiringScopeGate>);

      expect(screen.queryByTestId('reader')).toBeNull();
      expect(renderReads).toEqual([]);
    });

    it('treats a user with zero organizations (list loaded) as a resolved scope', () => {
      setScope('user-a', null, 'ready');
      renderGate(<RenderBodyReader />);
      expect(screen.queryByTestId('reader')).not.toBeNull();
    });
  });

  it('resets hiring state when the gate unmounts (sign-out)', () => {
    const reset = vi.fn();
    const off = registerHiringStateResetter(reset);
    const { unmount } = renderGate(<RenderBodyReader />);
    reset.mockClear();

    unmount();

    expect(reset).toHaveBeenCalled();
    off();
  });

  describe('stale asynchronous results', () => {
    function deferred<T>() {
      let resolve!: (value: T) => void;
      const promise = new Promise<T>((r) => { resolve = r; });
      return { promise, resolve };
    }

    const AsyncChild: React.FC<{ slow: Promise<string> }> = ({ slow }) => {
      const isCurrent = useIsHiringScopeCurrent();
      const [value, setValue] = useState('none');
      return (
        <button
          type="button"
          onClick={() => {
            void slow.then((result) => {
              if (isCurrent()) setValue(result);
            });
          }}
        >
          value:{value}
        </button>
      );
    };

    it('lets a result through while the scope is unchanged', async () => {
      const d = deferred<string>();
      renderGate(<AsyncChild slow={d.promise} />);
      act(() => screen.getByRole('button').click());
      await act(async () => d.resolve('fresh'));
      expect(screen.getByRole('button').textContent).toBe('value:fresh');
    });

    it('drops a late result from an old scope so it cannot reach the new scope', async () => {
      const d = deferred<string>();
      const { rerender } = renderGate(<AsyncChild slow={d.promise} />);
      act(() => screen.getByRole('button').click()); // request started under org-1

      setScope('user-a', 'org-2');
      rerender(<HiringScopeGate><AsyncChild slow={new Promise<string>(() => {})} /></HiringScopeGate>);
      expect(screen.getByRole('button').textContent).toBe('value:none');

      await act(async () => d.resolve('org1-late-result')); // arrives after the switch

      expect(screen.getByRole('button').textContent).toBe('value:none');
      expect(document.body.textContent).not.toContain('org1-late-result');
    });
  });
});
