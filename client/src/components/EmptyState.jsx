import React from 'react';
export default function EmptyState({ title, text, actionText, onAction }) {
  return (
    <div className="empty-state glass">
      <div className="empty-icon">✦</div>
      <h2>{title}</h2>
      <p>{text}</p>
      {actionText && <button className="primary" onClick={onAction}>{actionText}</button>}
    </div>
  );
}
