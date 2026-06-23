import React from 'react';
import { useEffect, useState } from 'react';
import { api } from '../services/api.js';
import AnimeCard from '../components/AnimeCard.jsx';
import Loader from '../components/Loader.jsx';
import EmptyState from '../components/EmptyState.jsx';

export default function ForYou({ onOpen, setPage, currentUser }) {
  const [state, setState] = useState({ loading: true, recommendations: [], topGenres: [], genreProfile: [], reason: '', activityCount: 0 });
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    if (!currentUser) {
      setState(value => ({ ...value, loading: false }));
      return;
    }

    setState(value => ({ ...value, loading: true }));
    api.activityRecommendations()
      .then(data => {
        if (!alive) return;
        setState({ loading: false, ...data });
      })
      .catch(err => {
        if (!alive) return;
        setError(err.message);
        setState(value => ({ ...value, loading: false }));
      });
    return () => { alive = false; };
  }, [currentUser]);

  if (!currentUser) {
    return <main className="page-stack"><EmptyState title="Login to unlock For You" text="AniMatch needs your activity, favorite genres, ratings, watchlist, and favorites to build personal recommendations." actionText="Login / Sign up" onAction={() => setPage('auth')} /></main>;
  }

  if (state.loading) return <Loader text="Building your anime taste profile..." />;
  if (error) return <div className="error glass">{error}</div>;

  return (
    <main className="page-stack">
      <section className="personal-hero glass">
        <div>
          <p className="eyebrow">Activity-based recommendations</p>
          <h1>For you, {currentUser.username}</h1>
          <p>{state.reason}</p>
        </div>
        <div className="taste-panel">
          <b>Tracked activity</b>
          <strong>{state.activityCount}</strong>
          <span>views, searches, ratings, favorites, and watchlist actions</span>
        </div>
      </section>

      <section className="feature-row">
        {(state.genreProfile || []).slice(0, 6).map(item => (
          <div className="feature-card glass" key={item.genre}>
            <span>✦</span>
            <b>{item.genre}</b>
            <p>Preference score: {item.score}</p>
          </div>
        ))}
      </section>

      {state.recommendations?.length ? (
        <section className="anime-grid full-grid">
          {state.recommendations.map(item => <AnimeCard key={item.id} anime={item} onOpen={onOpen} />)}
        </section>
      ) : (
        <EmptyState title="Start exploring to improve recommendations" text="Open anime details, search genres, add favorites, rate anime, or use the chatbot. Then this page will learn your taste." actionText="Discover anime" onAction={() => setPage('discover')} />
      )}
    </main>
  );
}
