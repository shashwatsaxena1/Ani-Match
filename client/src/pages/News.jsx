import React from 'react';
import { useEffect, useState } from 'react';
import { api } from '../services/api.js';
import Loader from '../components/Loader.jsx';

function dateLabel(value) {
  if (!value) return 'Date unavailable';
  try {
    return new Date(value).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  } catch {
    return 'Date unavailable';
  }
}

export default function News() {
  const [state, setState] = useState({ loading: true, season: '', news: [] });
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    api.latestNews()
      .then(data => { if (alive) setState({ loading: false, ...data }); })
      .catch(err => { if (alive) { setError(err.message); setState(value => ({ ...value, loading: false })); } });
    return () => { alive = false; };
  }, []);

  if (state.loading) return <Loader text="Fetching latest anime news..." />;
  if (error) return <div className="error glass">{error}</div>;

  return (
    <main className="page-stack">
      <section className="discover-panel glass">
        <p className="eyebrow">Anime News</p>
        <h1>Latest updates with anime name, season, and date.</h1>
        <p>News is fetched from Jikan/MyAnimeList related news for current seasonal anime. Each card keeps the anime title, season label, publish date, source link, and article image when available.</p>
      </section>

      <section className="news-grid">
        {state.news.map(item => (
          <a className="news-card big" href={item.url} target="_blank" rel="noreferrer" key={item.id}>
            {item.imageUrl && <img src={item.imageUrl} alt="" />}
            <div>
              <span>{item.animeName}</span>
              <h2>{item.title}</h2>
              <p>{item.excerpt || 'Open the full article for details.'}</p>
              <div className="news-meta">
                <b>{item.season || state.season}</b>
                <small>{dateLabel(item.date)}</small>
              </div>
            </div>
          </a>
        ))}
      </section>
    </main>
  );
}
