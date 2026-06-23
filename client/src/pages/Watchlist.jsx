import React from 'react';
import { useEffect, useState } from 'react';
import AnimeCard from '../components/AnimeCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { clearList, getList } from '../services/storage.js';

export default function Watchlist({ onOpen, setPage }) {
  const [tab, setTab] = useState('watchlist');
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const handler = () => setTick(value => value + 1);
    window.addEventListener('animatch-storage', handler);
    return () => window.removeEventListener('animatch-storage', handler);
  }, []);

  const list = getList(tab);

  return (
    <main className="page-stack">
      <section className="discover-panel glass">
        <p className="eyebrow">Library</p>
        <h1>Your anime space</h1>
        <div className="filter-row">
          {['watchlist', 'favorites', 'history'].map(item => (
            <button key={item} className={tab === item ? 'chip active' : 'chip'} onClick={() => setTab(item)}>
              {item[0].toUpperCase() + item.slice(1)} · {getList(item).length}
            </button>
          ))}
          {list.length > 0 && <button className="chip" onClick={() => clearList(tab)}>Clear {tab}</button>}
        </div>
      </section>

      {list.length === 0 ? (
        <EmptyState
          title={`No ${tab} yet`}
          text="Explore anime and save the titles you want to watch."
          actionText="Discover anime"
          onAction={() => setPage('discover')}
        />
      ) : (
        <section className="anime-grid full-grid">
          {list.map(item => <AnimeCard key={item.id} anime={item} onOpen={onOpen} />)}
        </section>
      )}
    </main>
  );
}
