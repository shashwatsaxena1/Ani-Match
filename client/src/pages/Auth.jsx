import React from 'react';
import { useMemo, useState } from 'react';
import { api } from '../services/api.js';
import { saveSession } from '../services/auth.js';

const GENRES = ['Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy', 'Horror', 'Mystery', 'Psychological', 'Romance', 'Sci-Fi', 'Slice of Life', 'Sports', 'Supernatural', 'Thriller'];

function splitList(value) {
  return String(value || '')
    .split(',')
    .map(item => item.trim())
    .filter(Boolean);
}

export default function Auth({ onAuthSuccess, setPage }) {
  const [mode, setMode] = useState('login');
  const [signupStep, setSignupStep] = useState('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [username, setUsername] = useState('');
  const [favoriteGenres, setFavoriteGenres] = useState([]);
  const [favoriteAnime, setFavoriteAnime] = useState('');
  const [favoriteManga, setFavoriteManga] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const passwordScore = useMemo(() => {
    let score = 0;
    if (password.length >= 10) score += 1;
    if (/[A-Z]/.test(password)) score += 1;
    if (/[0-9]/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;
    return score;
  }, [password]);

  function resetMessages() {
    setError('');
    setSuccess('');
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setSignupStep('email');
    setPassword('');
    setConfirmPassword('');
    setCode('');
    setDevCode('');
    resetMessages();
  }

  function toggleGenre(genre) {
    setFavoriteGenres(list => list.includes(genre) ? list.filter(item => item !== genre) : [...list, genre]);
  }

  async function login(event) {
    event.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      const session = await api.login({ email, password });
      saveSession(session);
      onAuthSuccess(session.user);
      setPage('profile');
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  async function startSignup(event) {
    event.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      const data = await api.startSignup(email);
      setDevCode(data.devVerificationCode || '');
      setSignupStep('verify');
      setSuccess('Verification code generated. Use the code shown below for this MVP demo.');
    } catch (err) {
      setError(err.message || 'Could not start signup');
    } finally {
      setLoading(false);
    }
  }

  async function verifyEmail(event) {
    event.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      await api.verifyEmail({ email, code });
      setSignupStep('complete');
      setSuccess('Email verified. Now set your password and anime taste profile.');
    } catch (err) {
      setError(err.message || 'Verification failed');
    } finally {
      setLoading(false);
    }
  }

  async function completeSignup(event) {
    event.preventDefault();
    resetMessages();

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const session = await api.completeSignup({
        email,
        password,
        username,
        favoriteGenres,
        favoriteAnime: splitList(favoriteAnime),
        favoriteManga: splitList(favoriteManga)
      });
      saveSession(session);
      onAuthSuccess(session.user);
      setPage('profile');
    } catch (err) {
      setError(err.message || 'Could not complete signup');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-hero glass">
        <p className="eyebrow">AniMatch Account</p>
        <h1>Your anime identity starts here.</h1>
        <p>
          Create a production-ready account with email verification, stronger password rules, favorite genres, favorite anime, and favorite manga preferences.
        </p>
        <div className="auth-feature-grid">
          <span>Email verification</span>
          <span>Password login</span>
          <span>Favorite genres</span>
          <span>Anime & manga profile</span>
        </div>
      </section>

      <section className="auth-card glass">
        <div className="auth-tabs">
          <button className={mode === 'login' ? 'active' : ''} onClick={() => switchMode('login')}>Login</button>
          <button className={mode === 'signup' ? 'active' : ''} onClick={() => switchMode('signup')}>Sign up</button>
        </div>

        {error && <div className="auth-alert error-alert">{error}</div>}
        {success && <div className="auth-alert success-alert">{success}</div>}

        {mode === 'login' ? (
          <form className="auth-form" onSubmit={login}>
            <label>Email</label>
            <input type="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" required />

            <label>Password</label>
            <input type="password" value={password} onChange={event => setPassword(event.target.value)} placeholder="Enter your password" required />

            <button className="primary" disabled={loading}>{loading ? 'Logging in...' : 'Login'}</button>
            <p className="auth-switch">New here? <button type="button" onClick={() => switchMode('signup')}>Create an account</button></p>
          </form>
        ) : (
          <>
            <div className="stepper">
              <span className={signupStep === 'email' ? 'active' : ''}>1 Email</span>
              <span className={signupStep === 'verify' ? 'active' : ''}>2 Verify</span>
              <span className={signupStep === 'complete' ? 'active' : ''}>3 Profile</span>
            </div>

            {signupStep === 'email' && (
              <form className="auth-form" onSubmit={startSignup}>
                <label>Email</label>
                <input type="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" required />
                <button className="primary" disabled={loading}>{loading ? 'Sending code...' : 'Send verification code'}</button>
              </form>
            )}

            {signupStep === 'verify' && (
              <form className="auth-form" onSubmit={verifyEmail}>
                <label>Verification code</label>
                <input value={code} onChange={event => setCode(event.target.value)} placeholder="6-digit code" maxLength={6} required />
                {devCode && <div className="dev-code">Development verification code: <b>{devCode}</b></div>}
                <button className="primary" disabled={loading}>{loading ? 'Verifying...' : 'Verify email'}</button>
                <button className="secondary" type="button" onClick={() => setSignupStep('email')}>Change email</button>
              </form>
            )}

            {signupStep === 'complete' && (
              <form className="auth-form" onSubmit={completeSignup}>
                <label>Username</label>
                <input value={username} onChange={event => setUsername(event.target.value)} placeholder="Anime Explorer" />

                <label>Password</label>
                <input type="password" value={password} onChange={event => setPassword(event.target.value)} placeholder="10+ chars, A-z, number, symbol" required />
                <div className="password-meter"><span style={{ width: `${Math.max(passwordScore, 1) * 25}%` }} /></div>

                <label>Confirm password</label>
                <input type="password" value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} placeholder="Repeat password" required />

                <label>Favorite genres</label>
                <div className="filter-row">
                  {GENRES.map(genre => (
                    <button type="button" key={genre} className={favoriteGenres.includes(genre) ? 'chip active' : 'chip'} onClick={() => toggleGenre(genre)}>
                      {genre}
                    </button>
                  ))}
                </div>

                <label>Favorite anime</label>
                <input value={favoriteAnime} onChange={event => setFavoriteAnime(event.target.value)} placeholder="Naruto, Death Note, Jujutsu Kaisen" />

                <label>Favorite manga</label>
                <input value={favoriteManga} onChange={event => setFavoriteManga(event.target.value)} placeholder="One Piece, Berserk, Vagabond" />

                <button className="primary" disabled={loading}>{loading ? 'Creating account...' : 'Create account'}</button>
              </form>
            )}
          </>
        )}
      </section>
    </main>
  );
}
