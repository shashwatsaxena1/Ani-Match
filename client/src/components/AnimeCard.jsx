import React from 'react';
import { getList, toggleItem } from '../services/storage.js';
import { track, compactAnime } from '../services/activity.js';

function titleOf(anime) {
  if (!anime?.title) return anime?.type === 'MANGA' ? 'Untitled Manga' : 'Untitled Anime';
  if (typeof anime.title === 'string') return anime.title;
  return anime.title.english || anime.title.romaji || anime.title.native || (anime?.type === 'MANGA' ? 'Untitled Manga' : 'Untitled Anime');
}

function countText(anime) {
  if (anime.type === 'MANGA') return anime.chapters ? `${anime.chapters} ch` : anime.volumes ? `${anime.volumes} vol` : anime.format || 'Manga';
  return anime.episodes ? `${anime.episodes} eps` : anime.format || 'Anime';
}

export default function AnimeCard({ anime, onOpen, compact = false }) {
  const watchSaved = getList('watchlist').some(item => item.id === anime.id);
  const favSaved = getList('favorites').some(item => item.id === anime.id);

  function save(type) {
    const wasSaved = type === 'watchlist' ? watchSaved : favSaved;
    toggleItem(type, anime);
    const action = type === 'watchlist' ? (wasSaved ? 'watchlist_remove' : 'watchlist_add') : (wasSaved ? 'favorite_remove' : 'favorite_add');
    track(action, { anime: compactAnime(anime), genres: anime.genres || [] });
  }

  return (
    <article className={`anime-card ${compact ? 'compact' : ''}`}>
      <button className="poster-button" onClick={() => onOpen(anime.id)}>
        <img src={anime.coverImage?.extraLarge || anime.coverImage?.large || anime.coverImage?.medium} alt={titleOf(anime)} />
      </button>
      <div className="card-body">
        {(anime.custom || anime.matchLabel) && (
          <div className="badge-row">
            {anime.matchLabel && <span className="content-badge exact">{anime.matchLabel}</span>}
            {anime.custom && <span className={anime.contentKind === 'OFFICIAL_LICENSED' ? 'content-badge official' : 'content-badge creator'}>{anime.contentBadge || 'AniMatch Upload'}</span>}
          </div>
        )}
        <button className="card-title" onClick={() => onOpen(anime.id)}>{titleOf(anime)}</button>
        <div className="meta-row">
          <span>★ {anime.averageScore || anime.meanScore || anime.score || 'NA'}</span>
          <span>{countText(anime)}</span>
        </div>
        <div className="genre-row">
          {(anime.genres || []).slice(0, 3).map(genre => <span key={genre}>{genre}</span>)}
        </div>
        <div className="card-actions">
          <button onClick={() => save('watchlist')}>{watchSaved ? '✓ Watchlist' : '+ Watchlist'}</button>
          <button onClick={() => save('favorites')}>{favSaved ? '♥ Saved' : '♡ Fav'}</button>
        </div>
      </div>
    </article>
  );
}
