import React from 'react';
import {
  FileCheck2,
  Sparkles,
  CalendarCheck2,
  GitBranch,
  FileSpreadsheet
} from 'lucide-react';
import { recentActivities } from '../../services/mockData';
import { Badge } from '../common/Badge';
import { ActivityType } from '../../types';

export const RecentActivityFeed: React.FC = () => {
  const getActivityIcon = (type: ActivityType) => {
    switch (type) {
      case 'feedback':
        return (
          <div className="activity-type-icon activity-type-feedback">
            <FileCheck2 size={16} />
          </div>
        );
      case 'ai_eval':
        return (
          <div className="activity-type-icon activity-type-ai">
            <Sparkles size={16} />
          </div>
        );
      case 'interview_scheduled':
        return (
          <div className="activity-type-icon activity-type-interview">
            <CalendarCheck2 size={16} />
          </div>
        );
      case 'stage_changed':
        return (
          <div className="activity-type-icon activity-type-stage">
            <GitBranch size={16} />
          </div>
        );
      case 'rubric_created':
        return (
          <div className="activity-type-icon activity-type-ai">
            <FileSpreadsheet size={16} />
          </div>
        );
      default:
        return (
          <div className="activity-type-icon activity-type-feedback">
            <FileCheck2 size={16} />
          </div>
        );
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <div className="card-title-group">
          <h3 className="card-title">Recent Activity</h3>
          <p className="card-subtitle">Live audit stream of evaluations & candidate events</p>
        </div>
      </div>

      <div className="activity-feed-list">
        {recentActivities.map((act) => (
          <div key={act.id} className="activity-item">
            <div className="activity-icon-col">
              {getActivityIcon(act.type)}
            </div>

            <div className="activity-content">
              <div className="activity-header-line">
                <span className="activity-actor-name">
                  {act.actor.name}
                </span>
                <span className="activity-time">{act.timeAgo}</span>
              </div>

              <div className="activity-title">{act.title}</div>
              <p className="activity-desc">{act.description}</p>

              {act.badge && (
                <div style={{ marginTop: '0.25rem' }}>
                  <Badge variant={act.badge.variant} dot>
                    {act.badge.text}
                  </Badge>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
