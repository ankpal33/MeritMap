import React from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Layers,
  Users,
  AlertCircle,
  HelpCircle,
  TrendingUp,
  Sparkles
} from 'lucide-react';
import { InterviewPerformanceMetrics } from '../../types';

interface InterviewAnalyticsViewProps {
  interviewMetrics: InterviewPerformanceMetrics;
}

export const InterviewAnalyticsView: React.FC<InterviewAnalyticsViewProps> = ({
  interviewMetrics
}) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      {/* Overview Cards */}
      <div className="calibration-overview-grid">
        <div className="calibration-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 'var(--font-xs)', fontWeight: 600, color: 'var(--color-slate-500)', textTransform: 'uppercase' }}>
              Completion Velocity
            </span>
            <CheckCircle2 size={16} className="text-emerald-500" />
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--color-slate-900)' }}>
            {interviewMetrics.completionRate}%
          </div>
          <div style={{ fontSize: 'var(--font-xs)', color: 'var(--color-slate-500)' }}>
            {interviewMetrics.completedInterviews} of {interviewMetrics.totalScheduled} interviews concluded
          </div>
        </div>

        <div className="calibration-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 'var(--font-xs)', fontWeight: 600, color: 'var(--color-slate-500)', textTransform: 'uppercase' }}>
              Calibration Debriefs
            </span>
            <Layers size={16} className="text-indigo-500" />
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--color-slate-900)' }}>
            {interviewMetrics.calibrationRate}%
          </div>
          <div style={{ fontSize: 'var(--font-xs)', color: 'var(--color-slate-500)' }}>
            {interviewMetrics.calibratedDebriefs} formal calibration sessions logged
          </div>
        </div>

        <div className="calibration-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 'var(--font-xs)', fontWeight: 600, color: 'var(--color-slate-500)', textTransform: 'uppercase' }}>
              Score Variance
            </span>
            <AlertCircle size={16} className="text-amber-500" />
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--color-slate-900)' }}>
            {interviewMetrics.avgScoreVariance} pts
          </div>
          <div style={{ fontSize: 'var(--font-xs)', color: 'var(--color-slate-500)' }}>
            Average divergence between panel evaluators
          </div>
        </div>
      </div>

      {/* Evaluator Participation Breakdown */}
      <div className="eval-card">
        <div className="eval-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Users size={16} className="text-indigo-600" />
            <h4>Interviewer Participation & Activity</h4>
          </div>
          <span className="text-xs text-slate-500 font-medium">
            Active Panel Members: {interviewMetrics.interviewerBreakdown.length}
          </span>
        </div>

        <div className="analytics-table-container" style={{ border: 'none', boxShadow: 'none' }}>
          <table className="analytics-table">
            <thead>
              <tr>
                <th>Interviewer</th>
                <th>Interviews Conducted</th>
                <th>Scorecards Completed</th>
                <th>Feedback Turnaround</th>
                <th>Avg Calibration Alignment</th>
              </tr>
            </thead>
            <tbody>
              {interviewMetrics.interviewerBreakdown.map((int: { name: string; interviewsCount: number; scorecardsSubmitted: number; avgTurnaroundHours: number }, i: number) => (
                <tr key={i}>
                  <td style={{ fontWeight: 600, color: 'var(--color-slate-900)' }}>{int.name}</td>
                  <td>{int.interviewsCount}</td>
                  <td>{int.scorecardsSubmitted}</td>
                  <td>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <Clock size={12} color="#64748b" />
                      {int.avgTurnaroundHours} hrs
                    </span>
                  </td>
                  <td>
                    <span
                      style={{
                        padding: '0.125rem 0.5rem',
                        borderRadius: '9999px',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        backgroundColor: '#ecfdf5',
                        color: '#047857'
                      }}
                    >
                      High (94%)
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
