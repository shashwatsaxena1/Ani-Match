import React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import EmptyState from '../components/EmptyState.jsx';
import { api } from '../services/api.js';
import { compactAnime, getCommunityProfile, getList, saveCommunityProfile } from '../services/storage.js';
import { track } from '../services/activity.js';

function titleOf(anime) {
  if (!anime?.title) return anime?.name || 'Untitled Anime';
  if (typeof anime.title === 'string') return anime.title;
  return anime.title.english || anime.title.romaji || anime.title.native || 'Untitled Anime';
}

function posterOf(anime) {
  return anime?.coverImage?.extraLarge || anime?.coverImage?.large || anime?.coverImage?.medium || '';
}

function timeLabel(value) {
  try {
    return new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' }).format(new Date(value));
  } catch {
    return '';
  }
}

export default function Community({ onOpen, setPage, currentUser }) {
  const [rooms, setRooms] = useState([]);
  const [activeRoom, setActiveRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [nickname, setNickname] = useState(() => currentUser?.username || getCommunityProfile().nickname);
  const [roomSearch, setRoomSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [chatLoading, setChatLoading] = useState(false);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);
  const messageEndRef = useRef(null);

  useEffect(() => {
    if (currentUser?.username) setNickname(currentUser.username);
  }, [currentUser?.username]);

  useEffect(() => {
    const handler = () => setTick(value => value + 1);
    window.addEventListener('animatch-storage', handler);
    return () => window.removeEventListener('animatch-storage', handler);
  }, []);

  const favorites = useMemo(() => getList('favorites'), [tick]);

  async function loadRooms(shouldPickFirst = false) {
    try {
      const data = await api.communityRooms();
      setRooms(data.rooms || []);
      if (shouldPickFirst && !activeRoom && data.rooms?.[0]) setActiveRoom(data.rooms[0]);
    } catch (err) {
      setError(err.message || 'Could not load community rooms');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRooms(true);
  }, []);

  useEffect(() => {
    if (!activeRoom) return undefined;
    let cancelled = false;

    async function loadMessages() {
      try {
        const data = await api.communityMessages(activeRoom.id);
        if (!cancelled) {
          setMessages(data.messages || []);
          if (data.room) setActiveRoom(data.room);
        }
      } catch (err) {
        if (!cancelled) setError(err.message || 'Could not load messages');
      }
    }

    loadMessages();
    const interval = setInterval(loadMessages, 2500);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [activeRoom?.id]);

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeRoom?.id]);

  async function joinFromAnime(anime) {
    setChatLoading(true);
    setError('');
    try {
      const data = await api.createCommunityRoom(compactAnime(anime));
      setActiveRoom(data.room);
      track('community_join', { anime: compactAnime(anime), genres: anime.genres || [] });
      await loadRooms(false);
    } catch (err) {
      setError(err.message || 'Could not join room');
    } finally {
      setChatLoading(false);
    }
  }

  async function searchRooms(event) {
    event.preventDefault();
    if (!roomSearch.trim()) return;
    setChatLoading(true);
    setError('');
    try {
      const data = await api.search({ q: roomSearch.trim() });
      setSearchResults((data.anime || []).slice(0, 6));
    } catch (err) {
      setError(err.message || 'Search failed');
    } finally {
      setChatLoading(false);
    }
  }

  async function sendMessage(event) {
    event.preventDefault();
    if (!activeRoom || !text.trim()) return;
    const profile = saveCommunityProfile({ nickname });
    const outgoing = text.trim();
    setText('');
    try {
      await api.sendCommunityMessage(activeRoom.id, { user: profile.nickname, text: outgoing });
      const data = await api.communityMessages(activeRoom.id);
      setMessages(data.messages || []);
    } catch (err) {
      setError(err.message || 'Message could not be sent');
      setText(outgoing);
    }
  }

  return (
    <main className="page-stack community-page">
      <section className="community-hero glass">
        <div>
          <p className="eyebrow">Community</p>
          <h1>Choose your favorite anime. Join its fan room.</h1>
          <p className="hero-copy">
            Fans who pick the same anime enter the same room and can chat together. This MVP uses the running backend as the shared chat server.
          </p>
        </div>
        <div className="community-profile-card glass-soft">
          <label>Your chat name</label>
          <input value={nickname} onChange={event => setNickname(event.target.value)} maxLength={32} />
          <button className="primary-button" onClick={() => saveCommunityProfile({ nickname })}>Save name</button>
        </div>
      </section>

      {error && <section className="error glass">{error}</section>}

      <section className="community-layout">
        <aside className="community-sidebar glass">
          <div className="sidebar-block">
            <h2>Your favorite anime rooms</h2>
            {favorites.length === 0 ? (
              <div className="mini-empty">
                <p>No favorites yet. Save anime as favorite first or search below.</p>
                <button onClick={() => setPage('discover')}>Discover anime</button>
              </div>
            ) : (
              <div className="room-list">
                {favorites.map(anime => (
                  <button key={anime.id} className="room-card" onClick={() => joinFromAnime(anime)}>
                    <img src={posterOf(anime)} alt={titleOf(anime)} />
                    <span>{titleOf(anime)}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="sidebar-block">
            <h2>Popular rooms</h2>
            {loading ? <p className="muted-text">Loading rooms...</p> : (
              <div className="room-list">
                {rooms.map(room => (
                  <button
                    key={room.id}
                    className={activeRoom?.id === room.id ? 'room-card active' : 'room-card'}
                    onClick={() => setActiveRoom(room)}
                  >
                    <img src={posterOf(room)} alt={room.title} />
                    <span>{room.title}</span>
                    <small>{room.messageCount} messages</small>
                  </button>
                ))}
              </div>
            )}
          </div>

          <form className="sidebar-block room-search" onSubmit={searchRooms}>
            <h2>Create / find a room</h2>
            <input value={roomSearch} onChange={event => setRoomSearch(event.target.value)} placeholder="Search anime title..." />
            <button disabled={chatLoading}>{chatLoading ? 'Searching...' : 'Search anime'}</button>
          </form>

          {searchResults.length > 0 && (
            <div className="sidebar-block">
              <h2>Search results</h2>
              <div className="room-list">
                {searchResults.map(anime => (
                  <button key={anime.id} className="room-card" onClick={() => joinFromAnime(anime)}>
                    <img src={posterOf(anime)} alt={titleOf(anime)} />
                    <span>{titleOf(anime)}</span>
                    <small>Join room</small>
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>

        <section className="community-chat glass">
          {!activeRoom ? (
            <EmptyState
              title="Select an anime room"
              text="Pick a favorite anime room from the left side to start chatting with other fans."
              actionText="Explore anime"
              onAction={() => setPage('discover')}
            />
          ) : (
            <>
              <div className="community-chat-header">
                <img src={posterOf(activeRoom)} alt={activeRoom.title} />
                <div>
                  <p className="eyebrow">Fan room</p>
                  <h2>{activeRoom.title}</h2>
                  <p>Talk about episodes, characters, theories, recommendations, and fan moments.</p>
                </div>
                {activeRoom.animeId && <button onClick={() => onOpen(activeRoom.animeId)}>Open anime</button>}
              </div>

              <div className="community-messages">
                {messages.map(message => (
                  <article key={message.id} className={message.role === 'system' ? 'community-message system' : 'community-message'}>
                    <div className="message-topline">
                      <b>{message.user}</b>
                      <span>{timeLabel(message.createdAt)}</span>
                    </div>
                    <p>{message.text}</p>
                  </article>
                ))}
                <div ref={messageEndRef} />
              </div>

              <form className="community-form" onSubmit={sendMessage}>
                <input value={text} onChange={event => setText(event.target.value)} placeholder={`Message ${activeRoom.title} fans...`} maxLength={700} />
                <button disabled={!text.trim()}>Send</button>
              </form>
            </>
          )}
        </section>
      </section>
    </main>
  );
}
