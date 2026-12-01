import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Users,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  Info,
  Sparkles,
  ShieldCheck,
  Plus,
  X,
  Scale
} from 'lucide-react';
import { Candidate, Position } from '../../types';
import { CandidateEvaluation } from '../../services/ai/aiTypes';
import { candidatesService } from '../../services/candidatesService';
import { positionsService } from '../../services/positionsService';
import { aiEvaluationService } from '../../services/ai/aiEvaluationService';
import { Button } from '../../components/common/Button';
import { Avatar } from '../../components/common/Avatar';

export const CandidateComparisonPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const positionIdParam = searchParams.get('positionId');
  const selectedParam = searchParams.get('selected');

  const [positions, setPositions] = useState<Position[]>([]);
  const [selectedPositionId, setSelectedPositionId] = useState<string>('');
  const [positionCandidates, setPositionCandidates] = useState<Candidate[]>([]);
  const [selectedCandidateIds, setSelectedCandidateIds] = useState<string[]>([]);
  const [evaluations, setEvaluations] = useState<Record<string, CandidateEvaluation | null>>({});

  useEffect(() => {
    const allPos = positionsService.getPositions();
    setPositions(allPos);

    const initialPosId = positionIdParam || allPos[0]?.id || '';
    setSelectedPositionId(initialPosId);
  }, [positionIdParam]);

  useEffect(() => {
    if (!selectedPositionId) return;

    const cands = candidatesService.getCandidatesByPositionId(selectedPositionId);
    setPositionCandidates(cands);

    // Initial selected candidates (up to 3 or 4)
    if (selectedParam && cands.some((c: Candidate) => c.id === selectedParam)) {
      const rest = cands.filter((c: Candidate) => c.id !== selectedParam).slice(0, 2).map((c: Candidate) => c.id);
      setSelectedCandidateIds([selectedParam, ...rest]);
    } else {
      setSelectedCandidateIds(cands.slice(0, 3).map((c: Candidate) => c.id));
    }
  }, [selectedPositionId, selectedParam]);

  // Load evaluations for selected candidates
  useEffect(() => {
    const evMap: Record<string, CandidateEvaluation | null> = {};
    const pos = positions.find((p) => p.id === selectedPositionId);

    selectedCandidateIds.forEach((cId) => {
      let ev = aiEvaluationService.getEvaluationForCandidate(cId);
      if (!ev && pos) {
        const cand = positionCandidates.find((c) => c.id === cId);
        if (cand) {
          // Trigger generation asynchronously if missing
          aiEvaluationService.generateEvaluation(cand, pos).then((newEv) => {
            setEvaluations((prev) => ({ ...prev, [cId]: newEv }));
          });
        }
      }
      evMap[cId] = ev;
    });

    setEvaluations(evMap);
  }, [selectedCandidateIds, selectedPositionId, positionCandidates]);

  const activePosition = positions.find((p) => p.id === selectedPositionId);
  const selectedCandidates = positionCandidates.filter((c) =>
    selectedCandidateIds.includes(c.id)
  );
  const availableCandidates = positionCandidates.filter(
    (c) => !selectedCandidateIds.includes(c.id)
  );

  const handleToggleCandidate = (candId: string) => {
    if (selectedCandidateIds.includes(candId)) {
      if (selectedCandidateIds.length > 1) {
        setSelectedCandidateIds((prev) => prev.filter((id) => id !== candId));
      }
    } else {
      if (selectedCandidateIds.length < 4) {
        setSelectedCandidateIds((prev) => [...prev, candId]);
      }
    }
  };

  const getRatingBadgeClass = (rating: string | undefined) => {
    switch (rating) {
      case 'Excellent':
        return 'rating-excellent';
      case 'Good':
        return 'rating-good';
      case 'Partial':
        return 'rating-partial';
      case 'Not Evidenced':
      case 'Insufficient Information':
      default:
        return 'rating-not-evidenced';
    }
  };

  return (
    <div className="page-container">
      {/* Top Breadcrumb / Nav */}
      <div className="page-header" style={{ marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate('/candidates')}
          >
            <ArrowLeft size={14} />
            <span>Candidate Directory</span>
          </Button>
          <div className="eval-ai-badge" style={{ margin: 0 }}>
            <Scale size={13} />
            <span>Multi-Candidate Objective Comparison</span>
          </div>
        </div>
      </div>

      {/* Control Strip: Position Selector + Candidate Add Chips */}
      <div className="comparison-control-strip">
        <div className="comparison-position-select-wrap">
          <label className="comparison-control-label">Position Evaluation Framework:</label>
          <select
            className="form-select"
            value={selectedPositionId}
            onChange={(e) => setSelectedPositionId(e.target.value)}
          >
            {positions.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title} ({p.department}) — {p.candidatesCount || 0} candidates
              </option>
            ))}
          </select>
        </div>

        {/* Candidate Selector Badges */}
        <div className="comparison-candidate-pills-wrap">
          <span className="comparison-control-label">Selected for Comparison (Max 4):</span>
          <div className="comparison-chips-row">
            {selectedCandidates.map((cand) => (
              <div key={cand.id} className="candidate-select-chip active">
                <span>{cand.fullName}</span>
                {selectedCandidateIds.length > 1 && (
                  <button
                    type="button"
                    className="chip-remove-btn"
                    onClick={() => handleToggleCandidate(cand.id)}
                    aria-label={`Remove ${cand.fullName}`}
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            ))}

            {availableCandidates.length > 0 && selectedCandidateIds.length < 4 && (
              <div className="add-candidate-chip-dropdown">
                {availableCandidates.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className="candidate-select-chip add-btn"
                    onClick={() => handleToggleCandidate(c.id)}
                  >
                    <Plus size={12} />
                    <span>Add {c.fullName}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Comparison Notice */}
      <div className="comparison-transparency-card">
        <Info size={16} color="#6366f1" style={{ flexShrink: 0, marginTop: '2px' }} />
        <div className="comparison-transparency-text">
          <strong>Objective Multi-Signal Matrix:</strong> Candidates are compared strictly against the identical rubric criteria configured for <em>{activePosition?.title}</em>. Missing evidence is explicitly denoted rather than scored as zero. MeritMap does not automatically rank or declare a winner.
        </div>
      </div>

      {/* Comparison Grid Table */}
      {selectedCandidates.length > 0 ? (
        <div className="comparison-table-wrapper">
          <table className="comparison-matrix-table">
            <thead>
              <tr>
                <th className="matrix-dimension-col">Evaluation Dimension</th>
                {selectedCandidates.map((cand) => {
                  const ev = evaluations[cand.id];
                  const isOutdated = ev ? aiEvaluationService.checkIsOutdated(ev, activePosition || ({} as any), cand).isOutdated : false;

                  return (
                    <th key={cand.id} className="matrix-candidate-col">
                      <div className="matrix-cand-header-box">
                        <Avatar name={cand.fullName} size="md" src={cand.avatar} />
                        <div className="matrix-cand-header-info">
                          <div className="matrix-cand-name">{cand.fullName}</div>
                          <div className="matrix-cand-role">{cand.designation}</div>
                          <div className="matrix-cand-company">{cand.currentCompany || 'N/A'}</div>
                          {isOutdated && (
                            <span style={{ fontSize: '10px', color: '#b45309', backgroundColor: '#fffbeb', border: '1px solid #fde68a', padding: '2px 6px', borderRadius: '4px', marginTop: '4px', display: 'inline-block' }}>
                              ⚠ Outdated Rubric Version
                            </span>
                          )}
                        </div>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody>
              {/* Section 1: Overview & Metrics */}
              <tr className="matrix-section-row">
                <td colSpan={selectedCandidates.length + 1}>
                  1. Experience & Calibrated Metrics
                </td>
              </tr>

              <tr>
                <td className="matrix-dim-name">Total Relevant Experience</td>
                {selectedCandidates.map((cand) => (
                  <td key={cand.id} className="matrix-val-cell">
                    <strong>{cand.totalExperience} years</strong>
                    <div className="cell-subtext">{cand.location}</div>
                  </td>
                ))}
              </tr>

              <tr>
                <td className="matrix-dim-name">
                  Calibrated Evidence Score
                  <span className="dim-sub">(Normalized across evidenced criteria weights)</span>
                </td>
                {selectedCandidates.map((cand) => {
                  const ev = evaluations[cand.id];
                  return (
                    <td key={cand.id} className="matrix-val-cell">
                      {ev ? (
                        ev.weightedScore !== null ? (
                          <div className="score-cell-wrap">
                            <span className="score-hero-val">{ev.weightedScore}</span>
                            <span className="score-hero-max">/ 100</span>
                            <div className="cell-subtext">Raw: {ev.metrics?.rawScore ?? '—'} / 5.0</div>
                          </div>
                        ) : (
                          <div>
                            <span style={{ fontSize: '15px', fontWeight: 700, color: '#94a3b8' }}>N/A</span>
                            <div className="cell-subtext">Insufficient Evidence</div>
                          </div>
                        )
                      ) : (
                        <span className="cell-subtext">Calibrating...</span>
                      )}
                    </td>
                  );
                })}
              </tr>

              <tr>
                <td className="matrix-dim-name">
                  Evidence Coverage
                  <span className="dim-sub">(Weighted rubric coverage & count)</span>
                </td>
                {selectedCandidates.map((cand) => {
                  const ev = evaluations[cand.id];
                  return (
                    <td key={cand.id} className="matrix-val-cell">
                      {ev ? (
                        <div>
                          <strong style={{ color: '#6366f1', fontSize: '15px' }}>{ev.evidenceCoverage}%</strong>
                          <div className="cell-subtext">
                            {ev.metrics?.evaluatedRubricWeight || 0}% / {ev.metrics?.totalRubricWeight || 100}% weight
                          </div>
                          <div className="cell-subtext">
                            ({ev.metrics?.evaluatedCriteriaCount || 0} of {ev.metrics?.totalCriteriaCount || 5} criteria assessed)
                          </div>
                        </div>
                      ) : (
                        <span className="cell-subtext">—</span>
                      )}
                    </td>
                  );
                })}
              </tr>

              {/* Section 2: Position Criteria Breakdown */}
              <tr className="matrix-section-row">
                <td colSpan={selectedCandidates.length + 1}>
                  2. Position-Specific Criteria Evaluation ({activePosition?.evaluationCriteria?.length || 0} Criteria)
                </td>
              </tr>

              {activePosition?.evaluationCriteria?.map((crit) => (
                <tr key={crit.id}>
                  <td className="matrix-dim-name">
                    <div className="crit-dim-title">{crit.name}</div>
                    <span className="crit-dim-weight">{crit.weight}% weight</span>
                  </td>
                  {selectedCandidates.map((cand) => {
                    const ev = evaluations[cand.id];
                    const assessment = ev?.criterionAssessments?.find(
                      (a) => a.criterionId === crit.id
                    );
                    const rating = assessment?.reviewerRatingOverride || assessment?.rating;

                    return (
                      <td key={cand.id} className="matrix-val-cell">
                        {rating ? (
                          <div className="crit-eval-cell-box">
                            <span
                              className={`competency-rating-tag ${getRatingBadgeClass(
                                rating
                              )}`}
                            >
                              {rating}
                            </span>
                            <p className="crit-eval-summary-text">
                              {assessment?.evidenceSummary || 'No summary'}
                            </p>
                          </div>
                        ) : (
                          <span className="unassessed-tag">Not Evaluated</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}

              {/* Section 3: Skills & Strengths */}
              <tr className="matrix-section-row">
                <td colSpan={selectedCandidates.length + 1}>
                  3. Key Strengths & Core Skills
                </td>
              </tr>

              <tr>
                <td className="matrix-dim-name">Core Extracted Skills</td>
                {selectedCandidates.map((cand) => (
                  <td key={cand.id} className="matrix-val-cell">
                    <div className="comparison-skills-wrap">
                      {cand.extractedProfile?.skills?.slice(0, 5).map((s) => (
                        <span key={s.id || s.name} className="candidate-skill-chip">
                          {s.name}
                        </span>
                      ))}
                    </div>
                  </td>
                ))}
              </tr>

              <tr>
                <td className="matrix-dim-name">Demonstrated Strengths</td>
                {selectedCandidates.map((cand) => {
                  const ev = evaluations[cand.id];
                  return (
                    <td key={cand.id} className="matrix-val-cell">
                      {ev && ev.strengths ? (
                        <ul className="comparison-bullet-list">
                          {ev.strengths.slice(0, 3).map((st) => (
                            <li key={st.id}>{st.title}</li>
                          ))}
                        </ul>
                      ) : (
                        <span className="cell-subtext">—</span>
                      )}
                    </td>
                  );
                })}
              </tr>

              {/* Section 4: Investigation Areas */}
              <tr className="matrix-section-row">
                <td colSpan={selectedCandidates.length + 1}>
                  4. Investigation Areas & Information Gaps
                </td>
              </tr>

              <tr>
                <td className="matrix-dim-name">Areas for Interview Probe</td>
                {selectedCandidates.map((cand) => {
                  const ev = evaluations[cand.id];
                  return (
                    <td key={cand.id} className="matrix-val-cell">
                      {ev && ev.developmentAreas && ev.developmentAreas.length > 0 ? (
                        <ul className="comparison-bullet-list gap-bullets">
                          {ev.developmentAreas.map((g) => (
                            <li key={g.id}>
                              <strong>{g.title}:</strong> {g.description}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <span className="cell-subtext" style={{ color: '#10b981' }}>
                          No significant gaps identified
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      ) : (
        <div className="placeholder-card" style={{ padding: '3rem', textAlign: 'center' }}>
          <p>No candidates available for this position to compare.</p>
        </div>
      )}
    </div>
  );
};
