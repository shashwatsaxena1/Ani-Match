import React from 'react';
import { useEffect, useState } from 'react';
import { api } from '../services/api.js';
import AnimeCard from '../components/AnimeCard.jsx';
import Loader from '../components/Loader.jsx';
import { track } from '../services/activity.js';

const genreButtons = ['Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy', 'Mystery', 'Psychological', 'Romance', 'Sci-Fi', 'Slice of Life', 'Sports', 'Thriller'];
const moodPresets = [
  { label: 'Dark & serious', genres: ['Thriller', 'Psychological'] },
  { label: 'Emotional', genres: ['Drama', 'Romance'] },
  { label: 'Chill comedy', genres: ['Comedy', 'Slice of Life'] },
  { label: 'Hype action', genres: ['Action', 'Adventure'] },
  { label: 'Magic fantasy', genres: ['Fantasy', 'Adventure'] }
];

export default function Discover({ initialQuery, onOpen }) {
  const [query, setQuery] = useState(initialQuery || '');
  const [genres, setGenres] = useState([]);
  const [shortOnly, setShortOnly] = useState(false);
  const [anime, setAnime] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setQuery(initialQuery || '');
  }, [initialQuery]);

  useEffect(() => {
    const timer = setTimeout(() => runSearch(), 250);
    return () => clearTimeout(timer);
  }, [query, genres, shortOnly]);

  async function runSearch() {
    setLoading(true);
    setError('');
    try {
      const result = await api.search({ q: query, genres, maxEpisodes: shortOnly ? 31 : '' });
      setAnime(result.anime);
      if (query.trim() || genres.length || shortOnly) track('search', { query, genres });
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }

  function toggleGenre(genre) {
    setGenres(value => value.includes(genre) ? value.filter(item => item !== genre) : [...value, genre]);
  }

  return (
    <main className="page-stack">
      <section className="discover-panel glass">
        <div>
          <p className="eyebrow">Discover</p>
          <h1>Find anime by genre, mood, theme, or title.</h1>
        </div>
        <input
          className="big-input"
          value={query}
          onChange={event => setQuery(event.target.value)}
          placeholder="Try: Monster, romance, dark fantasy, short anime..."
        />
        <div className="filter-row">
          {genreButtons.map(genre => (
            <button key={genre} className={genres.includes(genre) ? 'chip active' : 'chip'} onClick={() => toggleGenre(genre)}>{genre}</button>
          ))}
        </div>
        <div className="filter-row">
          {moodPresets.map(preset => (
            <button key={preset.label} className="chip glow" onClick={() => setGenres(preset.genres)}>{preset.label}</button>
          ))}
          <button className={shortOnly ? 'chip active' : 'chip'} onClick={() => setShortOnly(value => !value)}>Under 30 episodes</button>
          <button className="chip" onClick={() => { setQuery(''); setGenres([]); setShortOnly(false); }}>Reset</button>
        </div>
      </section>

      {loading && <Loader text="Searching anime..." />}
      {error && <div className="error glass">{error}</div>}
      {!loading && !error && (
        <section className="anime-grid full-grid">
          {anime.map(item => <AnimeCard key={item.id} anime={item} onOpen={onOpen} />)}
        </section>
      )}
    </main>
  );
}
