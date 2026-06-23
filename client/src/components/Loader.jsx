import React from 'react';
export default function Loader({ text = 'Loading anime magic...' }) {
  return (
    <div className="loader-card glass">
      <div className="spinner" />
      <p>{text}</p>
    </div>
  );
}
