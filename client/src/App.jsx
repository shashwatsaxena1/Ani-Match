import React from 'react';
import { useEffect, useState } from 'react';
import Header from './components/Header.jsx';
import Home from './pages/Home.jsx';
import Discover from './pages/Discover.jsx';
import Detail from './pages/Detail.jsx';
import Chatbot from './pages/Chatbot.jsx';
import Watchlist from './pages/Watchlist.jsx';
import Profile from './pages/Profile.jsx';
import Community from './pages/Community.jsx';
import Auth from './pages/Auth.jsx';
import ForYou from './pages/ForYou.jsx';
import Admin from './pages/Admin.jsx';
import News from './pages/News.jsx';
import CreatorStudio from './pages/CreatorStudio.jsx';
import Library from './pages/Library.jsx';
import MediaPage from './pages/MediaPage.jsx';
import { api } from './services/api.js';
import { clearSession, getStoredUser, getToken, updateStoredUser } from './services/auth.js';

export default function App() {
  const [page, setPage] = useState('home');
  const [lastPage, setLastPage] = useState('home');
  const [selectedAnimeId, setSelectedAnimeId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentUser, setCurrentUser] = useState(() => getStoredUser());
  const [authChecked, setAuthChecked] = useState(false);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('animatch.theme') !== 'light');

  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? 'dark' : 'light';
    localStorage.setItem('animatch.theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    let cancelled = false;

    async function validateSession() {
      if (!getToken()) {
        setAuthChecked(true);
        return;
      }
      try {
        const data = await api.me();
        if (!cancelled) {
          setCurrentUser(data.user);
          updateStoredUser(data.user);
        }
      } catch {
        clearSession();
        if (!cancelled) setCurrentUser(null);
      } finally {
        if (!cancelled) setAuthChecked(true);
      }
    }

    validateSession();
    return () => { cancelled = true; };
  }, []);

  function openAnime(id) {
    setLastPage(page === 'detail' ? lastPage : page);
    setSelectedAnimeId(id);
    setPage('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function onSearch(query) {
    setSearchQuery(query);
    setPage('discover');
  }

  function onAuthSuccess(user) {
    setCurrentUser(user);
  }

  function onUserUpdate(user) {
    setCurrentUser(user);
    updateStoredUser(user);
  }

  async function logout() {
    try {
      await api.logout();
    } catch {
      // Local logout should still happen even if the server session already expired.
    }
    clearSession();
    setCurrentUser(null);
    setPage('home');
  }

  function renderPage() {
    if (page === 'detail' && selectedAnimeId) {
      return <Detail animeId={selectedAnimeId} onOpen={openAnime} goBack={() => setPage(lastPage || 'home')} />;
    }
    if (page === 'discover') return <Discover initialQuery={searchQuery} onOpen={openAnime} />;
    if (page === 'chat') return <Chatbot onOpen={openAnime} />;
    if (page === 'watchlist') return <Watchlist onOpen={openAnime} setPage={setPage} />;
    if (page === 'community') return <Community onOpen={openAnime} setPage={setPage} currentUser={currentUser} />;
    if (page === 'foryou') return <ForYou onOpen={openAnime} setPage={setPage} currentUser={currentUser} />;
    if (page === 'news') return <News />;
    if (page === 'library') return <Library onOpen={openAnime} setPage={setPage} />;
    if (page === 'anime') return <MediaPage type="ANIME" onOpen={openAnime} />;
    if (page === 'manga') return <MediaPage type="MANGA" onOpen={openAnime} />;
    if (page === 'admin') return <Admin currentUser={currentUser} setPage={setPage} />;
    if (page === 'creator') return <CreatorStudio currentUser={currentUser} setPage={setPage} onUserUpdate={onUserUpdate} />;
    if (page === 'auth') return <Auth onAuthSuccess={onAuthSuccess} setPage={setPage} />;
    if (page === 'profile') return <Profile setPage={setPage} currentUser={currentUser} onUserUpdate={onUserUpdate} authChecked={authChecked} />;
    return <Home onOpen={openAnime} setPage={setPage} />;
  }

  return (
    <div className="app-shell">
      <div className="bg-orb one" />
      <div className="bg-orb two" />
      <Header
        page={page}
        setPage={setPage}
        onSearch={onSearch}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        currentUser={currentUser}
        onLogout={logout}
      />
      {renderPage()}
      <footer className="footer">AniMatch MVP · Licensed anime/manga streaming + discovery + Creator Studio.</footer>
    </div>
  );
}
