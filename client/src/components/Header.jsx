import React from 'react';
import { useState } from 'react';

export default function Header({ page, setPage, onSearch, darkMode, setDarkMode, currentUser, onLogout }) {
  const [query, setQuery] = useState('');

  function submit(event) {
    event.preventDefault();
    onSearch(query.trim());
  }

  const links = [
    ['home', 'Home'],
    ['discover', 'Discover'],
    ['library', 'Stream'],
    ['foryou', 'For You'],
    ['chat', 'AI Bot'],
    ['community', 'Community'],
    ['news', 'News'],
    ...(currentUser ? [['creator', 'Creator Studio']] : []),
    ['watchlist', 'Watchlist'],
    ...(currentUser?.role === 'admin' ? [['admin', 'Admin']] : []),
    [currentUser ? 'profile' : 'auth', currentUser ? 'Profile' : 'Login']
  ];

  return (
    <header className="topbar glass">
      <button className="brand" onClick={() => setPage('home')} aria-label="Go home">
        <span className="brand-orb">A</span>
        <span>AniMatch</span>
      </button>

      <form className="search" onSubmit={submit}>
        <span>⌕</span>
        <input
          value={query}
          onChange={event => setQuery(event.target.value)}
          placeholder="Search anime, mood, theme..."
        />
      </form>

      <nav className="navlinks">
        {links.map(([key, label]) => (
          <button key={key} className={page === key ? 'active' : ''} onClick={() => setPage(key)}>
            {label}
          </button>
        ))}
        {currentUser && <button className="logout-link" onClick={onLogout}>Logout</button>}
      </nav>

      <button
        className="theme-toggle"
        onClick={() => setDarkMode(value => !value)}
        title="Toggle dark and light mode"
        aria-label="Toggle dark and light mode"
        aria-pressed={darkMode}
      >
        <span className="theme-toggle-icon">{darkMode ? '🌙' : '☀️'}</span>
        <span>{darkMode ? 'Dark' : 'Light'}</span>
      </button>
    </header>
  );
}
