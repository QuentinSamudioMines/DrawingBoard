import React from 'react';
import { useStore } from '../store/useStore';
import './CollabIndicator.css';

export const CollabIndicator = () => {
  const { users } = useStore();

  const getUserColor = (userId) => {
    const colors = [
      '#ef4444', '#f97316', '#eab308', '#84cc16', 
      '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', 
      '#ec4899', '#f43f5e'
    ];
    const hash = userId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return colors[hash % colors.length];
  };

  return (
    <div className="collab-indicator">
      <div className="collab-header">
        <span>Collaborators</span>
        <span className="user-count">{users.size}</span>
      </div>
      <div className="user-list">
        {Array.from(users.values()).map(user => (
          <div key={user.id} className="user-item">
            <div 
              className="user-avatar" 
              style={{ backgroundColor: getUserColor(user.id) }}
            >
              {user.name ? user.name.slice(0, 2).toUpperCase() : user.id.slice(0, 2).toUpperCase()}
            </div>
            <div className="user-info">
              <div className="user-name">
                {user.name || `User ${user.id.slice(-4)}`}
              </div>
              <div className="cursor-position">
                Cursor: ({Math.round(user.cursor.x)}, {Math.round(user.cursor.y)})
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
