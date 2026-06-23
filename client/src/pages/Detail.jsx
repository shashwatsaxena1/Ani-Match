import React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { api } from '../services/api.js';
import { getRatings, isSaved, rateAnime, saveHistory, toggleItem } from '../services/storage.js';
import { track, compactAnime } from '../services/activity.js';
import AnimeCard from '../components/AnimeCard.jsx';
import Loader from '../components/Loader.jsx';

function titleOf(anime) {
  if (!anime?.title) return 'Anime';
  return anime.title.english || anime.title.romaji || anime.title.native || 'Anime';
}

function clean(text = '') {
  return text.replace(/<br\s*\/?\>/gi, '\n').replace(/<[^>]+>/g, '').replace(/\n{3,}/g, '\n\n');
}

function firstEpisode(anime) {
  const list = anime?.episodeList || [];
  if (list.length) return list[0];
  if (anime?.videoUrl) {
    return {
      number: anime.episodeNumber || 1,
      title: anime.episodeTitle || `Episode ${anime.episodeNumber || 1}`,
      videoUrl: anime.videoUrl,
      subtitles: anime.subtitleLanguages || [],
      dubs: anime.dubLanguages || []
    };
  }
  return null;
}

function firstChapter(anime) {
  const list = anime?.chapterList || [];
  if (list.length) return list[0];
  if (anime?.mangaUrl) {
    return {
      number: anime.chapterNumber || 1,
      title: anime.chapterTitle || `Chapter ${anime.chapterNumber || 1}`,
      pdfUrl: anime.mangaUrl,
      pageUrls: []
    };
  }
  return null;
}

export default function Detail({ animeId, onOpen, goBack }) {
  const [anime, setAnime] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [storageTick, setStorageTick] = useState(0);
  const [news, setNews] = useState([]);
  const [newsError, setNewsError] = useState('');
  const [selectedEpisode, setSelectedEpisode] = useState(null);
  const [selectedChapter, setSelectedChapter] = useState(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setNews([]);
    setNewsError('');
    setSelectedEpisode(null);
    setSelectedChapter(null);

    api.detail(animeId)
      .then(result => {
        if (!alive) return;
        setAnime(result.anime);
        setSelectedEpisode(firstEpisode(result.anime));
        setSelectedChapter(firstChapter(result.anime));
        saveHistory(result.anime);
        track('view', { anime: compactAnime(result.anime), genres: result.anime.genres || [] });
        if (result.anime.type !== 'MANGA' && !result.anime.custom) {
          api.animeNews(result.anime.id)
            .then(newsResult => { if (alive) setNews(newsResult.news || []); })
            .catch(err => { if (alive) setNewsError(err.message); });
        }
        setLoading(false);
      })
      .catch(error => {
        if (!alive) return;
        setError(error.message);
        setLoading(false);
      });
    return () => { alive = false; };
  }, [animeId]);

  useEffect(() => {
    const handler = () => setStorageTick(value => value + 1);
    window.addEventListener('animatch-storage', handler);
    return () => window.removeEventListener('animatch-storage', handler);
  }, []);

  const related = useMemo(() => {
    const relationNodes = anime?.relations?.edges
      ?.filter(edge => edge.node?.type === 'ANIME')
      ?.map(edge => ({ ...edge.node, relationType: edge.relationType })) || [];
    const recNodes = anime?.recommendations?.nodes
      ?.map(node => node.mediaRecommendation)
      ?.filter(Boolean) || [];
    return [...relationNodes, ...recNodes].slice(0, 12);
  }, [anime]);

  const mangaOptions = useMemo(() => {
    return anime?.relations?.edges
      ?.filter(edge => edge.node?.type === 'MANGA')
      ?.map(edge => ({ ...edge.node, relationType: edge.relationType }))
      ?.slice(0, 6) || [];
  }, [anime]);

  if (loading) return <Loader />;
  if (error) return <div className="error glass">{error}</div>;
  if (!anime) return <div className="error glass">Anime not found.</div>;

  const streamingLinks = (anime.externalLinks || []).filter(link => !link.isDisabled && ['STREAMING', 'SOCIAL', 'INFO'].includes(link.type));
  const userRating = getRatings()[anime.id] || 0;
  const isManga = anime.type === 'MANGA';
  const episodeList = anime.episodeList?.length ? anime.episodeList : (firstEpisode(anime) ? [firstEpisode(anime)] : []);
  const chapterList = anime.chapterList?.length ? anime.chapterList : (firstChapter(anime) ? [firstChapter(anime)] : []);
  const canStream = !isManga && Boolean(selectedEpisode?.videoUrl || anime.videoUrl || anime.trailerUrl);
  const canRead = isManga && Boolean(selectedChapter?.pdfUrl || selectedChapter?.pageUrls?.length || anime.mangaUrl);
  const badgeText = anime.contentBadge || (anime.custom ? (anime.source === 'Creator upload' ? 'Creator Original' : 'Official Licensed') : 'AniList Discovery');

  return (
    <main className="detail-page">
      <section className="detail-hero" style={{ backgroundImage: `linear-gradient(90deg, rgba(8,9,24,.98), rgba(12,15,38,.78), rgba(12,15,38,.45)), url(${anime.bannerImage || anime.coverImage?.extraLarge})` }}>
        <button className="back-button" onClick={goBack}>← Back</button>
        <div className="detail-content">
          <img className="detail-poster" src={anime.coverImage?.extraLarge || anime.coverImage?.large} alt={titleOf(anime)} />
          <div className="detail-info">
            <p className="eyebrow">{anime.format || (isManga ? 'Manga' : 'Anime')} · {anime.status || 'Unknown status'}</p>
            <div className="badge-row">
              <span className={anime.contentKind === 'OFFICIAL_LICENSED' ? 'content-badge official' : anime.contentKind === 'CREATOR_ORIGINAL' ? 'content-badge creator' : 'content-badge muted'}>{badgeText}</span>
              {canStream && <span className="content-badge stream-ready">Stream Ready</span>}
              {canRead && <span className="content-badge stream-ready">Reader Ready</span>}
            </div>
            <h1>{titleOf(anime)}</h1>
            <div className="meta-row large">
              <span>★ {anime.averageScore || anime.meanScore || 'NA'}</span>
              <span>{isManga ? `${anime.chapters || chapterList.length || 'NA'} chapters` : anime.episodes ? `${anime.episodes} episodes` : 'Episodes unknown'}</span>
              {!isManga && <span>{anime.duration ? `${anime.duration} min` : 'Duration NA'}</span>}
              <span>{anime.season && anime.seasonYear ? `${anime.season} ${anime.seasonYear}` : anime.seasonYear || 'Year NA'}</span>
            </div>
            <div className="genre-row large">
              {(anime.genres || []).map(genre => <span key={genre}>{genre}</span>)}
            </div>
            <p className="synopsis">{clean(anime.description)}</p>
            <div className="hero-actions wrap">
              {canStream && <a className="primary as-link" href="#watch-player">▶ Watch Now</a>}
              {canRead && <a className="primary as-link" href="#manga-reader">📖 Read Now</a>}
              <button className="secondary" onClick={() => { const wasSaved = isSaved('watchlist', anime.id); toggleItem('watchlist', anime); track(wasSaved ? 'watchlist_remove' : 'watchlist_add', { anime: compactAnime(anime), genres: anime.genres || [] }); setStorageTick(value => value + 1); }}>
                {isSaved('watchlist', anime.id) ? '✓ In Watchlist' : '+ Add Watchlist'}
              </button>
              <button className="secondary" onClick={() => { const wasSaved = isSaved('favorites', anime.id); toggleItem('favorites', anime); track(wasSaved ? 'favorite_remove' : 'favorite_add', { anime: compactAnime(anime), genres: anime.genres || [] }); setStorageTick(value => value + 1); }}>
                {isSaved('favorites', anime.id) ? '♥ Favorite' : '♡ Add Favorite'}
              </button>
            </div>
            <div className="rating-box glass">
              <span>Your rating:</span>
              {[1, 2, 3, 4, 5].map(star => (
                <button key={star} className={star <= userRating ? 'star active' : 'star'} onClick={() => { rateAnime(anime.id, star); track('rating', { anime: compactAnime(anime), genres: anime.genres || [], rating: star }); setStorageTick(value => value + 1); }}>★</button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {canStream && (
        <section id="watch-player" className="glass stream-player-panel">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Licensed Streaming</p>
              <h2>{selectedEpisode?.title || 'Episode Player'}</h2>
              <p>Episode {selectedEpisode?.number || anime.episodeNumber || 1} · {anime.subtitleLanguages?.length ? `Subs: ${anime.subtitleLanguages.join(', ')}` : 'Subtitle info not set'} · {anime.dubLanguages?.length ? `Dubs: ${anime.dubLanguages.join(', ')}` : 'Dub info not set'}</p>
            </div>
          </div>
          <div className="video-frame">
            {selectedEpisode?.videoUrl ? (
              <video controls poster={selectedEpisode.thumbnailUrl || anime.thumbnailUrl || anime.coverImage?.large} src={selectedEpisode.videoUrl} />
            ) : anime.trailerUrl ? (
              <video controls poster={anime.coverImage?.large} src={anime.trailerUrl} />
            ) : (
              <div className="empty-player">No video URL added yet.</div>
            )}
          </div>
          {episodeList.length > 1 && (
            <div className="episode-list">
              {episodeList.map(episode => (
                <button key={`${episode.number}-${episode.videoUrl}`} className={selectedEpisode?.number === episode.number ? 'episode-card active' : 'episode-card'} onClick={() => { setSelectedEpisode(episode); track('watch_episode_select', { anime: compactAnime(anime), genres: anime.genres || [], query: `Episode ${episode.number}` }); }}>
                  <b>Ep {episode.number}</b>
                  <span>{episode.title}</span>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {canRead && (
        <section id="manga-reader" className="glass manga-reader-panel">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Licensed Manga Reader</p>
              <h2>{selectedChapter?.title || 'Manga Reader'}</h2>
              <p>Chapter {selectedChapter?.number || anime.chapterNumber || 1} · {anime.readerMode === 'page' ? 'Page-by-page mode' : 'Vertical reader mode'}</p>
            </div>
          </div>
          {chapterList.length > 1 && (
            <div className="episode-list">
              {chapterList.map(chapter => (
                <button key={`${chapter.number}-${chapter.pdfUrl || chapter.pageUrls?.[0]}`} className={selectedChapter?.number === chapter.number ? 'episode-card active' : 'episode-card'} onClick={() => { setSelectedChapter(chapter); track('read_chapter_select', { anime: compactAnime(anime), genres: anime.genres || [], query: `Chapter ${chapter.number}` }); }}>
                  <b>Ch {chapter.number}</b>
                  <span>{chapter.title}</span>
                </button>
              ))}
            </div>
          )}
          {selectedChapter?.pageUrls?.length ? (
            <div className={anime.readerMode === 'page' ? 'manga-pages page-mode' : 'manga-pages'}>
              {selectedChapter.pageUrls.map((url, index) => <img key={`${url}-${index}`} src={url} alt={`Page ${index + 1}`} />)}
            </div>
          ) : selectedChapter?.pdfUrl ? (
            <iframe className="pdf-reader" src={selectedChapter.pdfUrl} title={`${titleOf(anime)} ${selectedChapter.title}`} />
          ) : (
            <div className="empty-player">No chapter file or page images added yet.</div>
          )}
        </section>
      )}

      <section className="detail-columns">
        <div className="glass info-panel">
          <h2>{isManga ? 'Authors / Publisher' : 'Studios'}</h2>
          <p>{isManga ? (anime.authors?.join(', ') || anime.studios?.nodes?.map(studio => studio.name).join(', ') || 'Not available') : (anime.studios?.nodes?.map(studio => studio.name).join(', ') || 'Not available')}</p>
          <h2>Rights & Availability</h2>
          {anime.custom ? (
            <div className="license-box">
              <p><b>{badgeText}</b></p>
              <p>Rights owner: {anime.rightsOwner || 'Not set'}</p>
              <p>Territory: {anime.licenseTerritory || 'Not set'}</p>
              <p>License: {anime.licenseStartDate || 'Start NA'} → {anime.licenseEndDate || 'End NA'}</p>
              {anime.licenseNote && <p>{anime.licenseNote}</p>}
            </div>
          ) : streamingLinks.length ? (
            <div className="link-list">
              {streamingLinks.slice(0, 8).map(link => <a key={link.id} href={link.url} target="_blank" rel="noreferrer">{link.site} ↗</a>)}
            </div>
          ) : (
            <p>No official external streaming links were provided by the data source for this title.</p>
          )}

          {!isManga && mangaOptions.length > 0 && (
            <div className="manga-option-box">
              <h3>For manga</h3>
              <p>Related manga pages you can visit for this title.</p>
              <div className="link-list manga-link-list">
                {mangaOptions.map(item => (
                  <button key={item.id} className="link-button" onClick={() => onOpen(item.id)}>
                    {titleOf(item)} · {item.relationType || 'Manga'}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {!isManga && (
          <div className="glass info-panel">
            <h2>Characters & Voice Actors</h2>
            <div className="character-grid">
              {anime.characters?.edges?.slice(0, 8).map(edge => (
                <div className="character-card" key={edge.node.id}>
                  <img src={edge.node.image?.medium || edge.node.image?.large} alt={edge.node.name?.full} />
                  <div>
                    <b>{edge.node.name?.full}</b>
                    <small>{edge.role}</small>
                    {edge.voiceActors?.[0] && <span>VA: {edge.voiceActors[0].name?.full}</span>}
                  </div>
                </div>
              ))}
              {!anime.characters?.edges?.length && <p>No character data added for this licensed upload yet.</p>}
            </div>
          </div>
        )}
      </section>

      {!isManga && (
        <section className="glass info-panel wide">
          <div className="section-heading"><h2>News for this anime</h2><p>{anime.season && anime.seasonYear ? `${anime.season} ${anime.seasonYear}` : 'Latest related updates'}</p></div>
          {news.length > 0 ? (
            <div className="news-grid compact-news">
              {news.slice(0, 4).map(item => (
                <a className="news-card" href={item.url} target="_blank" rel="noreferrer" key={item.id}>
                  {item.imageUrl && <img src={item.imageUrl} alt="" />}
                  <div>
                    <span>{item.animeName} · {item.season}</span>
                    <b>{item.title}</b>
                    <small>{item.date ? new Date(item.date).toLocaleDateString() : 'Date unavailable'}</small>
                  </div>
                </a>
              ))}
            </div>
          ) : (
            <p>{newsError ? `News unavailable: ${newsError}` : 'No recent news found for this title yet.'}</p>
          )}
        </section>
      )}

      {!!related.length && (
        <section className="section-block">
          <div className="section-heading"><h2>Related Anime</h2></div>
          <div className="anime-grid horizontal">
            {related.map(item => <AnimeCard key={item.id} anime={item} onOpen={onOpen} compact />)}
          </div>
        </section>
      )}
    </main>
  );
}
