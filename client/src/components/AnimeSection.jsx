import React from 'react';
import AnimeCard from './AnimeCard.jsx';

export default function AnimeSection({ title, subtitle, anime = [], onOpen, actionLabel = '', onAction }) {
  return (
    <section className="section-block">
      <div className="section-heading">
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {actionLabel && onAction && (
          <button className="secondary section-action" onClick={onAction}>{actionLabel}</button>
        )}
      </div>
      <div className="anime-grid horizontal">
        {anime.map(item => <AnimeCard key={item.id} anime={item} onOpen={onOpen} />)}
      </div>
    </section>
  );
}
