import React from 'react';
import { useEffect, useState } from 'react';
import { api } from '../services/api.js';
import AnimeSection from '../components/AnimeSection.jsx';
import Loader from '../components/Loader.jsx';

function titleOf(anime) {
  return anime?.title?.english || anime?.title?.romaji || anime?.title?.native || 'Featured Anime';
}

export default function Home({ onOpen, setPage }) {
  const [state, setState] = useState({
    loading: true,
    trending: [],
    popular: [],
    seasonal: [],
    recommendedAnime: [],
    topManga: [],
    recommendedManga: [],
    season: ''
  });
  const [error, setError] = useState('');
  const [installPrompt, setInstallPrompt] = useState(null);
  const [installStatus, setInstallStatus] = useState('Install AniMatch on your device for a faster app-like experience.');

  useEffect(() => {
    let alive = true;
    Promise.all([
      api.trending(),
      api.popular(),
      api.seasonal(),
      api.recommendedAnime(),
      api.topManga(),
      api.recommendedManga()
    ])
      .then(([trending, popular, seasonal, recommendedAnime, topManga, recommendedManga]) => {
        if (!alive) return;
        setState({
          loading: false,
          trending: trending.anime || [],
          popular: popular.anime || [],
          seasonal: seasonal.anime || [],
          recommendedAnime: recommendedAnime.anime || [],
          topManga: topManga.manga || [],
          recommendedManga: recommendedManga.manga || [],
          season: `${seasonal.season} ${seasonal.seasonYear}`
        });
      })
      .catch(error => {
        if (!alive) return;
        setError(error.message);
        setState(value => ({ ...value, loading: false }));
      });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    function onBeforeInstallPrompt(event) {
      event.preventDefault();
      setInstallPrompt(event);
      setInstallStatus('AniMatch is ready to install on this device.');
    }

    function onAppInstalled() {
      setInstallPrompt(null);
      setInstallStatus('AniMatch is installed successfully.');
    }

    const isStandalone = window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone;
    if (isStandalone) {
      setInstallStatus('AniMatch is already running as an installed app.');
    }

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  async function installApp() {
    if (installPrompt) {
      installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setInstallStatus('Installing AniMatch...');
      } else {
        setInstallStatus('Installation cancelled. You can try again anytime.');
      }
      setInstallPrompt(null);
      return;
    }

    setInstallStatus('Install prompt is not available yet. In Chrome, open menu ⋮ → Cast, save and share → Install page/app.');
  }

  if (state.loading) return <Loader />;
  if (error) return <div className="error glass">{error}</div>;

  const hero = state.trending[0];

  return (
    <main className="page-stack">
      {hero && (
        <section className="hero" style={{ backgroundImage: `linear-gradient(90deg, rgba(7,9,24,.95), rgba(16,19,50,.72), rgba(16,19,50,.35)), url(${hero.bannerImage || hero.coverImage?.extraLarge})` }}>
          <div className="hero-content">
            <div className="pill">Trending now</div>
            <h1>{titleOf(hero)}</h1>
            <p>{(hero.description || '').replace(/<[^>]+>/g, '').slice(0, 260)}...</p>
            <div className="hero-actions">
              <button className="primary" onClick={() => onOpen(hero.id)}>View Details</button>
              <button className="secondary" onClick={() => setPage('chat')}>Ask AI what to watch</button>
            </div>
          </div>
        </section>
      )}

      <AnimeSection title="Trending Anime" subtitle="What anime fans are watching right now" anime={state.trending} onOpen={onOpen} actionLabel="See more anime" onAction={() => setPage('anime')} />
      <AnimeSection title="Recommended Anime" subtitle="Strong anime picks for your next watch" anime={state.recommendedAnime} onOpen={onOpen} actionLabel="See more anime" onAction={() => setPage('anime')} />
      <AnimeSection title={`Popular this season ${state.season ? `· ${state.season}` : ''}`} subtitle="Seasonal picks based on AniList data" anime={state.seasonal} onOpen={onOpen} actionLabel="See season anime" onAction={() => setPage('anime')} />
      <AnimeSection title="Top Manga" subtitle="Popular manga readers are following now" anime={state.topManga} onOpen={onOpen} actionLabel="See more manga" onAction={() => setPage('manga')} />
      <AnimeSection title="Recommended Manga" subtitle="High-rated manga picks for your reading list" anime={state.recommendedManga} onOpen={onOpen} actionLabel="See more manga" onAction={() => setPage('manga')} />
      <AnimeSection title="All-time Popular" subtitle="Safe picks for beginners and anime fans" anime={state.popular} onOpen={onOpen} actionLabel="See more anime" onAction={() => setPage('anime')} />

      <section className="install-cta glass">
        <div className="install-copy">
          <div className="pill">Download App</div>
          <h2>Install AniMatch as an app</h2>
          <p>{installStatus}</p>
        </div>
        <div className="install-actions">
          <button className="primary install-button" onClick={installApp}>Download / Install App</button>
          <small>Works as a PWA on supported browsers like Chrome and Edge.</small>
        </div>
      </section>
    </main>
  );
}
