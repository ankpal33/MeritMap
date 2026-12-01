import React from 'react';
import { currentUser } from '../../services/mockData';
import { Avatar } from '../common/Avatar';

interface UserProfileSectionProps {
  collapsed?: boolean;
}

export const UserProfileSection: React.FC<UserProfileSectionProps> = ({ collapsed }) => {
  if (collapsed) {
    return (
      <div className="sidebar-footer flex-center" title={`${currentUser.name} • ${currentUser.role}`}>
        <div className="user-avatar-wrapper">
          <Avatar src={currentUser.avatar} name={currentUser.name} size="md" />
          <span className="user-online-badge" />
        </div>
      </div>
    );
  }

  return (
    <div className="sidebar-footer">
      <button type="button" className="user-profile-button" title="View Account Settings">
        <div className="user-avatar-wrapper">
          <Avatar src={currentUser.avatar} name={currentUser.name} size="md" />
          <span className="user-online-badge" />
        </div>
        <div className="user-meta">
          <div className="user-name text-truncate">{currentUser.name}</div>
          <div className="user-role text-truncate">{currentUser.role}</div>
        </div>
      </button>
    </div>
  );
};
