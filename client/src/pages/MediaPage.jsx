import React from 'react';
import { useEffect, useState } from 'react';
import { api } from '../services/api.js';
import AnimeCard from '../components/AnimeCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Loader from '../components/Loader.jsx';

const GENRES = ['Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy', 'Horror', 'Mystery', 'Romance', 'Sci-Fi', 'Slice of Life', 'Sports', 'Supernatural', 'Thriller'];

export default function MediaPage({ type = 'ANIME', onOpen }) {
  const [query, setQuery] = useState('');
  const [genres, setGenres] = useState([]);
  const [media, setMedia] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const isManga = type === 'MANGA';

  async function load() {
    setLoading(true);
    setError('');
    try {
      const result = await api.browseMedia({ q: query, type, genres, limit: 28 });
      setMedia(result.media || []);
    } catch (err) {
      setError(err.message || `${isManga ? 'Manga' : 'Anime'} failed to load.`);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [type, genres.join('|')]);

  function submit(event) {
    event.preventDefault();
    load();
  }

  function toggleGenre(genre) {
    setGenres(current => current.includes(genre) ? current.filter(item => item !== genre) : [...current, genre]);
  }

  return (
    <main className="page-stack media-page">
      <section className="admin-hero glass">
        <div>
          <p className="eyebrow">{isManga ? 'Manga Library' : 'Anime Library'}</p>
          <h1>{isManga ? 'Explore manga by genre, title, and theme.' : 'Explore anime by genre, title, and mood.'}</h1>
          <p>{isManga ? 'Browse top manga, licensed manga, and manga discovered from AniList.' : 'Browse popular anime, licensed anime, and anime discovered from AniList.'}</p>
        </div>
        <div className="admin-stats">
          <div><b>{media.length}</b><span>{isManga ? 'Manga' : 'Anime'}</span></div>
          <div><b>{genres.length}</b><span>Filters</span></div>
        </div>
      </section>

      <section className="glass library-controls">
        <form className="search library-search" onSubmit={submit}>
          <span>⌕</span>
          <input value={query} onChange={event => setQuery(event.target.value)} placeholder={isManga ? 'Search manga name, author, genre...' : 'Search anime name, genre, mood...'} />
        </form>
        <div className="filter-row genre-scroll">
          {GENRES.map(genre => <button key={genre} className={genres.includes(genre) ? 'chip active' : 'chip'} onClick={() => toggleGenre(genre)}>{genre}</button>)}
          <button className="chip" onClick={() => { setQuery(''); setGenres([]); }}>Reset</button>
        </div>
      </section>

      {loading && <Loader />}
      {error && <div className="error glass">{error}</div>}
      {!loading && !error && !media.length && (
        <EmptyState title={isManga ? 'No manga found' : 'No anime found'} text="Try another title or remove some genre filters." />
      )}

      <section className="anime-grid full-grid">
        {media.map(item => <AnimeCard key={item.id} anime={item} onOpen={onOpen} />)}
      </section>
    </main>
  );
}
