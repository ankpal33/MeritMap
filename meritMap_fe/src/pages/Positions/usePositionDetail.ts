import { useCallback, useEffect, useRef, useState } from 'react';
import { useOrganizations } from '../../organization/useOrganizations';
import {
  positionsApi,
  type PositionStatus,
  type PositionWithCriteria,
} from '../../services/api/positionsApi';
import { isApiError } from '../../services/api/apiErrors';

export interface UsePositionDetailResult {
  readonly position: PositionWithCriteria | null;
  readonly loading: boolean;
  readonly error: string | null;
  readonly role: string | null;
  readonly hasAccess: boolean;
  readonly isReadOnly: boolean;
  readonly canMutate: boolean;
  reload(): void;
  updateStatus(newStatus: PositionStatus): Promise<{ ok: boolean; error?: string }>;
  duplicate(): Promise<{ ok: boolean; newId?: string; error?: string }>;
}

export function usePositionDetail(positionId: string | undefined): UsePositionDetailResult {
  const { selectedOrganization } = useOrganizations();
  const organizationId = selectedOrganization?.id ?? null;
  const role = selectedOrganization?.role ?? null;

  const [position, setPosition] = useState<PositionWithCriteria | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const activeScopeRef = useRef<{ orgId: string; posId: string } | null>(null);

  const hasAccess = role !== 'interviewer' && role !== null;
  const isReadOnly = role === 'viewer';
  const canMutate = role === 'owner' || role === 'admin' || role === 'recruiter';

  const load = useCallback((orgId: string, posId: string) => {
    if (role === 'interviewer') {
      setPosition(null);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    positionsApi
      .getById(orgId, posId)
      .then((data) => {
        if (
          activeScopeRef.current?.orgId !== orgId ||
          activeScopeRef.current?.posId !== posId
        ) {
          return;
        }
        setPosition(data);
        setLoading(false);
      })
      .catch((err) => {
        if (
          activeScopeRef.current?.orgId !== orgId ||
          activeScopeRef.current?.posId !== posId
        ) {
          return;
        }
        setPosition(null);
        setLoading(false);
        setError(isApiError(err) ? err.message : 'Failed to load position.');
      });
  }, [role]);

  useEffect(() => {
    if (organizationId === null || !positionId) {
      activeScopeRef.current = null;
      setPosition(null);
      setLoading(false);
      setError(null);
      return;
    }

    activeScopeRef.current = { orgId: organizationId, posId: positionId };
    load(organizationId, positionId);

    return () => {
      activeScopeRef.current = null;
    };
  }, [organizationId, positionId, load]);

  const reload = useCallback(() => {
    if (organizationId && positionId) {
      load(organizationId, positionId);
    }
  }, [organizationId, positionId, load]);

  const updateStatus = useCallback(
    async (newStatus: PositionStatus) => {
      if (!organizationId || !position || !canMutate) {
        return { ok: false, error: 'Unauthorized to modify position.' };
      }
      try {
        const updated = await positionsApi.update(
          organizationId,
          position.id,
          position.version,
          { status: newStatus },
        );
        if (
          activeScopeRef.current?.orgId === organizationId &&
          activeScopeRef.current?.posId === position.id
        ) {
          setPosition((prev) => (prev ? { ...prev, ...updated } : prev));
        }
        return { ok: true };
      } catch (err) {
        const message = isApiError(err)
          ? err.status === 409
            ? 'This position was modified by another user. Please reload the page.'
            : err.message
          : 'Failed to update position status.';
        return { ok: false, error: message };
      }
    },
    [organizationId, position, canMutate],
  );

  const duplicate = useCallback(async () => {
    if (!organizationId || !position || !canMutate) {
      return { ok: false, error: 'Unauthorized to duplicate position.' };
    }
    try {
      const created = await positionsApi.create(organizationId, {
        title: `${position.title} (Copy)`,
        department: position.department,
        employmentType: position.employmentType,
        workplaceType: position.workplaceType,
        location: position.location,
        minYearsExperience: position.minYearsExperience,
        maxYearsExperience: position.maxYearsExperience,
        vacancies: position.vacancies,
        hiringManagerName: position.hiringManagerName,
        description: position.description,
        summary: position.summary,
        responsibilities: position.responsibilities,
        qualifications: position.qualifications,
        preferredQualifications: position.preferredQualifications,
        requiredSkills: position.requiredSkills,
        preferredSkills: position.preferredSkills,
      });

      if (position.criteria && position.criteria.length > 0) {
        await positionsApi.replaceCriteria(
          organizationId,
          created.id,
          1,
          position.criteria.map((c) => ({
            name: c.name,
            description: c.description,
            weight: c.weight,
            category: c.category,
            evaluationGuide: c.evaluationGuide,
          })),
        );
      }

      return { ok: true, newId: created.id };
    } catch (err) {
      const message = isApiError(err) ? err.message : 'Failed to duplicate position.';
      return { ok: false, error: message };
    }
  }, [organizationId, position, canMutate]);

  return {
    position,
    loading,
    error,
    role,
    hasAccess,
    isReadOnly,
    canMutate,
    reload,
    updateStatus,
    duplicate,
  };
}
