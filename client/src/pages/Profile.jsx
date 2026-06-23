import React from 'react';
import { useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { getList, getRatings } from '../services/storage.js';

const GENRES = ['Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy', 'Horror', 'Mystery', 'Psychological', 'Romance', 'Sci-Fi', 'Slice of Life', 'Sports', 'Supernatural', 'Thriller'];

function asText(list = []) {
  return Array.isArray(list) ? list.join(', ') : '';
}

function splitList(value) {
  return String(value || '')
    .split(',')
    .map(item => item.trim())
    .filter(Boolean);
}

export default function Profile({ setPage, currentUser, onUserUpdate, authChecked }) {
  const watchlist = getList('watchlist');
  const favorites = getList('favorites');
  const history = getList('history');
  const ratings = getRatings();
  const [username, setUsername] = useState(currentUser?.username || '');
  const [favoriteGenres, setFavoriteGenres] = useState(currentUser?.favoriteGenres || []);
  const [favoriteAnime, setFavoriteAnime] = useState(asText(currentUser?.favoriteAnime));
  const [favoriteManga, setFavoriteManga] = useState(asText(currentUser?.favoriteManga));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setUsername(currentUser?.username || '');
    setFavoriteGenres(currentUser?.favoriteGenres || []);
    setFavoriteAnime(asText(currentUser?.favoriteAnime));
    setFavoriteManga(asText(currentUser?.favoriteManga));
  }, [currentUser]);

  const topGenres = [...watchlist, ...favorites, ...history]
    .flatMap(item => item.genres || [])
    .reduce((acc, genre) => ({ ...acc, [genre]: (acc[genre] || 0) + 1 }), {});
  const sortedGenres = Object.entries(topGenres).sort((a, b) => b[1] - a[1]).slice(0, 8);

  function toggleGenre(genre) {
    setFavoriteGenres(list => list.includes(genre) ? list.filter(item => item !== genre) : [...list, genre]);
  }

  async function saveProfile(event) {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const data = await api.updateProfile({
        username,
        favoriteGenres,
        favoriteAnime: splitList(favoriteAnime),
        favoriteManga: splitList(favoriteManga)
      });
      onUserUpdate(data.user);
      setMessage('Profile updated successfully.');
    } catch (err) {
      setError(err.message || 'Could not update profile');
    } finally {
      setSaving(false);
    }
  }

  if (!authChecked) {
    return <main className="profile-page"><section className="loader-card glass"><div className="spinner" /></section></main>;
  }

  if (!currentUser) {
    return (
      <main className="profile-page">
        <section className="profile-card glass">
          <div className="avatar">ア</div>
          <div>
            <p className="eyebrow">Profile locked</p>
            <h1>Login to build your anime identity.</h1>
            <p>Create an account to save your verified profile, favorite genres, favorite anime, and favorite manga.</p>
            <button className="primary" onClick={() => setPage('auth')}>Login / Sign up</button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="profile-page">
      <section className="profile-card glass">
        <div className="avatar">{(currentUser.username || 'A').slice(0, 1).toUpperCase()}</div>
        <div>
          <p className="eyebrow">Verified profile</p>
          <h1>{currentUser.username}</h1>
          <p>{currentUser.email} · {currentUser.verified ? 'Email verified' : 'Email not verified'} · {currentUser.role === 'admin' ? 'Admin account' : 'User account'}</p>
          <div className="hero-actions wrap">
            <button className="primary" onClick={() => setPage('foryou')}>Open For You</button>
            {currentUser.role === 'admin' && <button className="secondary" onClick={() => setPage('admin')}>Open Admin Dashboard</button>}
          </div>
        </div>
      </section>

      <section className="stats-grid">
        <div className="stat-card glass"><b>{watchlist.length}</b><span>Watchlist</span></div>
        <div className="stat-card glass"><b>{favorites.length}</b><span>Favorites</span></div>
        <div className="stat-card glass"><b>{history.length}</b><span>History</span></div>
        <div className="stat-card glass"><b>{Object.keys(ratings).length}</b><span>Rated</span></div>
      </section>

      <section className="profile-columns">
        <form className="profile-editor glass" onSubmit={saveProfile}>
          <p className="eyebrow">Account taste profile</p>
          <h2>Edit your AniMatch profile</h2>
          {message && <div className="auth-alert success-alert">{message}</div>}
          {error && <div className="auth-alert error-alert">{error}</div>}

          <label>Username</label>
          <input value={username} onChange={event => setUsername(event.target.value)} placeholder="Anime Explorer" />

          <label>Favorite genres</label>
          <div className="filter-row">
            {GENRES.map(genre => (
              <button type="button" key={genre} className={favoriteGenres.includes(genre) ? 'chip active' : 'chip'} onClick={() => toggleGenre(genre)}>
                {genre}
              </button>
            ))}
          </div>

          <label>Favorite anime</label>
          <input value={favoriteAnime} onChange={event => setFavoriteAnime(event.target.value)} placeholder="Naruto, Death Note, Jujutsu Kaisen" />

          <label>Favorite manga</label>
          <input value={favoriteManga} onChange={event => setFavoriteManga(event.target.value)} placeholder="One Piece, Berserk, Vagabond" />

          <button className="primary" disabled={saving}>{saving ? 'Saving...' : 'Save profile'}</button>
        </form>

        <section className="glass info-panel wide">
          <h2>Your taste map</h2>
          {currentUser.favoriteGenres?.length ? (
            <div className="filter-row">
              {currentUser.favoriteGenres.map(genre => <button key={genre} className="chip active">{genre}</button>)}
            </div>
          ) : <p>No favorite genres saved yet.</p>}

          <h2>Favorite anime</h2>
          {currentUser.favoriteAnime?.length ? (
            <div className="filter-row">{currentUser.favoriteAnime.map(item => <button key={item} className="chip">{item}</button>)}</div>
          ) : <p>No favorite anime saved yet.</p>}

          <h2>Favorite manga</h2>
          {currentUser.favoriteManga?.length ? (
            <div className="filter-row">{currentUser.favoriteManga.map(item => <button key={item} className="chip">{item}</button>)}</div>
          ) : <p>No favorite manga saved yet.</p>}

          <h2>Local activity genres</h2>
          {sortedGenres.length ? (
            <div className="filter-row">
              {sortedGenres.map(([genre, count]) => <button key={genre} className="chip active">{genre} · {count}</button>)}
            </div>
          ) : (
            <p>Your activity taste map will appear after you save or open anime.</p>
          )}
          <button className="primary" onClick={() => setPage('foryou')}>View activity recommendations</button>
        </section>
      </section>
    </main>
  );
}
