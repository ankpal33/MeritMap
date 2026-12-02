import { useCallback, useEffect, useRef, useState } from 'react';
import { useOrganizations } from '../../organization/useOrganizations';
import {
  positionsApi,
  type Position,
  type PositionCriteriaInput,
  type PositionStatus,
} from '../../services/api/positionsApi';
import { isApiError } from '../../services/api/apiErrors';

export interface UsePositionsListResult {
  readonly positions: readonly Position[];
  readonly loading: boolean;
  readonly error: string | null;
  readonly role: string | null;
  readonly hasAccess: boolean;
  readonly isReadOnly: boolean;
  readonly canViewDrafts: boolean;
  readonly canMutate: boolean;
  reload(): void;
  pausePosition(position: Position): Promise<{ ok: boolean; error?: string }>;
  reopenPosition(position: Position): Promise<{ ok: boolean; error?: string }>;
  closePosition(position: Position): Promise<{ ok: boolean; error?: string }>;
  archivePosition(position: Position): Promise<{ ok: boolean; error?: string }>;
  restorePosition(position: Position): Promise<{ ok: boolean; error?: string }>;
  duplicatePosition(position: Position): Promise<{ ok: boolean; newPosition?: Position; error?: string }>;
}

export function usePositionsList(): UsePositionsListResult {
  const { selectedOrganization } = useOrganizations();
  const organizationId = selectedOrganization?.id ?? null;
  const role = selectedOrganization?.role ?? null;

  const [positions, setPositions] = useState<Position[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const activeOrgIdRef = useRef<string | null>(null);

  const hasAccess = role !== 'interviewer' && role !== null;
  const isReadOnly = role === 'viewer';
  const canViewDrafts = role !== 'viewer';
  const canMutate = role === 'owner' || role === 'admin' || role === 'recruiter';

  const load = useCallback((orgId: string) => {
    if (role === 'interviewer') {
      setPositions([]);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    positionsApi
      .list(orgId)
      .then((data) => {
        if (activeOrgIdRef.current !== orgId) return; // Discard stale response
        setPositions(data);
        setLoading(false);
      })
      .catch((err) => {
        if (activeOrgIdRef.current !== orgId) return; // Discard stale response
        setPositions([]);
        setLoading(false);
        setError(isApiError(err) ? err.message : 'Failed to load positions.');
      });
  }, [role]);

  useEffect(() => {
    if (organizationId === null) {
      activeOrgIdRef.current = null;
      setPositions([]);
      setLoading(false);
      setError(null);
      return;
    }

    activeOrgIdRef.current = organizationId;
    load(organizationId);

    return () => {
      activeOrgIdRef.current = null;
    };
  }, [organizationId, load]);

  const reload = useCallback(() => {
    if (organizationId !== null) {
      load(organizationId);
    }
  }, [organizationId, load]);

  const updateStatus = useCallback(
    async (position: Position, newStatus: PositionStatus) => {
      if (!organizationId || !canMutate) {
        return { ok: false, error: 'Unauthorized to modify position status.' };
      }
      try {
        const updated = await positionsApi.update(
          organizationId,
          position.id,
          position.version,
          { status: newStatus },
        );
        if (activeOrgIdRef.current === organizationId) {
          setPositions((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        }
        return { ok: true };
      } catch (err) {
        const message = isApiError(err)
          ? err.status === 409
            ? 'This position was modified by another user. Please reload the list.'
            : err.message
          : 'Failed to update position status.';
        return { ok: false, error: message };
      }
    },
    [organizationId, canMutate],
  );

  const pausePosition = useCallback(
    (position: Position) => updateStatus(position, 'paused'),
    [updateStatus],
  );

  const reopenPosition = useCallback(
    (position: Position) => updateStatus(position, 'open'),
    [updateStatus],
  );

  const closePosition = useCallback(
    (position: Position) => updateStatus(position, 'closed'),
    [updateStatus],
  );

  const archivePosition = useCallback(
    (position: Position) => updateStatus(position, 'archived'),
    [updateStatus],
  );

  const restorePosition = useCallback(
    (position: Position) => updateStatus(position, 'draft'),
    [updateStatus],
  );

  const duplicatePosition = useCallback(
    async (position: Position) => {
      if (!organizationId || !canMutate) {
        return { ok: false, error: 'Unauthorized to duplicate positions.' };
      }
      try {
        // Fetch detailed position to get full criteria
        const detailed = await positionsApi.getById(organizationId, position.id);

        // Create new position as draft
        const created = await positionsApi.create(organizationId, {
          title: `${detailed.title} (Copy)`,
          department: detailed.department,
          employmentType: detailed.employmentType,
          workplaceType: detailed.workplaceType,
          location: detailed.location,
          minYearsExperience: detailed.minYearsExperience,
          maxYearsExperience: detailed.maxYearsExperience,
          vacancies: detailed.vacancies,
          hiringManagerName: detailed.hiringManagerName,
          description: detailed.description,
          summary: detailed.summary,
          responsibilities: detailed.responsibilities,
          qualifications: detailed.qualifications,
          preferredQualifications: detailed.preferredQualifications,
          requiredSkills: detailed.requiredSkills,
          preferredSkills: detailed.preferredSkills,
        });

        // Copy criteria if any
        if (detailed.criteria && detailed.criteria.length > 0) {
          const criteriaPayload: PositionCriteriaInput[] = detailed.criteria.map((c) => ({
            name: c.name,
            description: c.description,
            weight: c.weight,
            category: c.category,
            evaluationGuide: c.evaluationGuide,
          }));
          await positionsApi.replaceCriteria(organizationId, created.id, 1, criteriaPayload);
        }

        if (activeOrgIdRef.current === organizationId) {
          load(organizationId);
        }
        return { ok: true, newPosition: created };
      } catch (err) {
        const message = isApiError(err) ? err.message : 'Failed to duplicate position.';
        return { ok: false, error: message };
      }
    },
    [organizationId, canMutate, load],
  );

  return {
    positions,
    loading,
    error,
    role,
    hasAccess,
    isReadOnly,
    canViewDrafts,
    canMutate,
    reload,
    pausePosition,
    reopenPosition,
    closePosition,
    archivePosition,
    restorePosition,
    duplicatePosition,
  };
}
