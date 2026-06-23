import React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { api } from '../services/api.js';
import EmptyState from '../components/EmptyState.jsx';
import Loader from '../components/Loader.jsx';

const TYPES = ['ALL', 'ANIME', 'MANGA'];
const KINDS = [
  ['ALL', 'All content'],
  ['OFFICIAL_LICENSED', 'Official Licensed'],
  ['CREATOR_ORIGINAL', 'Creator Original']
];
const GENRES = ['Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy', 'Horror', 'Mystery', 'Romance', 'Sci-Fi', 'Slice of Life', 'Supernatural', 'Thriller'];

function titleOf(item) {
  return item?.title?.english || item?.title?.romaji || item?.title?.native || 'Untitled';
}

function hasPlayable(item) {
  return item.type === 'ANIME' && (item.videoUrl || item.episodeList?.length);
}

function hasReadable(item) {
  return item.type === 'MANGA' && (item.mangaUrl || item.chapterList?.length);
}

export default function Library({ onOpen, setPage }) {
  const [media, setMedia] = useState([]);
  const [query, setQuery] = useState('');
  const [type, setType] = useState('ALL');
  const [contentKind, setContentKind] = useState('ALL');
  const [genres, setGenres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const result = await api.library({ q: query, type, contentKind, genres });
      setMedia(result.media || []);
    } catch (err) {
      setError(err.message || 'Library failed to load.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [type, contentKind, genres.join('|')]);

  function submit(event) {
    event.preventDefault();
    load();
  }

  function toggleGenre(genre) {
    setGenres(current => current.includes(genre) ? current.filter(item => item !== genre) : [...current, genre]);
  }

  const stats = useMemo(() => ({
    total: media.length,
    anime: media.filter(item => item.type === 'ANIME').length,
    manga: media.filter(item => item.type === 'MANGA').length,
    streamReady: media.filter(hasPlayable).length,
    readerReady: media.filter(hasReadable).length
  }), [media]);

  return (
    <main className="page-stack library-page">
      <section className="admin-hero glass">
        <div>
          <p className="eyebrow">Streaming Library</p>
          <h1>Licensed anime streaming and manga reading.</h1>
        </div>
        <div className="admin-stats">
          <div><b>{stats.total}</b><span>Titles</span></div>
          <div><b>{stats.streamReady}</b><span>Stream ready</span></div>
          <div><b>{stats.readerReady}</b><span>Reader ready</span></div>
          <div><b>{stats.manga}</b><span>Manga</span></div>
        </div>
      </section>

      <section className="glass library-controls">
        <form className="search library-search" onSubmit={submit}>
          <span>⌕</span>
          <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search licensed titles, creator originals, genres..." />
        </form>
        <div className="filter-row">
          {TYPES.map(item => <button key={item} className={type === item ? 'chip active' : 'chip'} onClick={() => setType(item)}>{item}</button>)}
        </div>
        <div className="filter-row">
          {KINDS.map(([value, label]) => <button key={value} className={contentKind === value ? 'chip active' : 'chip'} onClick={() => setContentKind(value)}>{label}</button>)}
        </div>
        <div className="filter-row genre-scroll">
          {GENRES.map(genre => <button key={genre} className={genres.includes(genre) ? 'chip active' : 'chip'} onClick={() => toggleGenre(genre)}>{genre}</button>)}
        </div>
      </section>

      {loading && <Loader />}
      {error && <div className="error glass">{error}</div>}
      {!loading && !error && !media.length && (
        <EmptyState title="No streaming titles yet" text="Login as admin and upload licensed anime or manga with video/chapter URLs." actionText="Go to Admin" onAction={() => setPage('admin')} />
      )}

      <section className="streaming-grid">
        {media.map(item => (
          <article className="stream-card glass" key={item.id}>
            <button className="poster-button" onClick={() => onOpen(item.id)}>
              <img src={item.coverImage?.extraLarge || item.coverImage?.large || item.coverImage?.medium} alt={titleOf(item)} />
            </button>
            <div className="stream-card-body">
              <div className="badge-row">
                <span className={item.contentKind === 'OFFICIAL_LICENSED' ? 'content-badge official' : 'content-badge creator'}>{item.contentBadge || (item.contentKind === 'OFFICIAL_LICENSED' ? 'Official Licensed' : 'Creator Original')}</span>
                <span className="content-badge muted">{item.type}</span>
              </div>
              <button className="card-title" onClick={() => onOpen(item.id)}>{titleOf(item)}</button>
              <div className="meta-row">
                <span>{item.type === 'ANIME' ? `${item.episodes || item.episodeList?.length || 'NA'} eps` : `${item.chapters || item.chapterList?.length || 'NA'} ch`}</span>
                <span>{item.season ? `${item.season} ${item.seasonYear}` : item.seasonYear || 'Year NA'}</span>
              </div>
              <div className="genre-row">{(item.genres || []).slice(0, 3).map(genre => <span key={genre}>{genre}</span>)}</div>
              <p>{(item.description || '').replace(/<[^>]+>/g, '').slice(0, 120)}{item.description?.length > 120 ? '...' : ''}</p>
              <div className="license-mini">
                <span>Rights: {item.rightsOwner || (item.contentKind === 'CREATOR_ORIGINAL' ? item.creatorChannelName || 'Creator' : 'Admin licensed')}</span>
                <span>{item.licenseTerritory || 'Territory not set'}</span>
              </div>
              <div className="hero-actions wrap">
                <button className="primary" onClick={() => onOpen(item.id)}>{item.type === 'MANGA' ? 'Read Manga' : hasPlayable(item) ? 'Watch Now' : 'Open Details'}</button>
                {item.officialUrl && <a className="secondary as-link" href={item.officialUrl} target="_blank" rel="noreferrer">Official ↗</a>}
              </div>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
