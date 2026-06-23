import React from 'react';
import { useEffect, useMemo, useState } from 'react';
import EmptyState from '../components/EmptyState.jsx';
import { api } from '../services/api.js';

const GENRES = ['Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy', 'Horror', 'Mystery', 'Psychological', 'Romance', 'Sci-Fi', 'Slice of Life', 'Sports', 'Supernatural', 'Thriller'];
const SEASONS = ['WINTER', 'SPRING', 'SUMMER', 'FALL'];

const applyInitial = {
  channelName: '',
  bio: '',
  avatarUrl: '',
  bannerUrl: '',
  links: '',
  genres: [],
  rightsDeclaration: false
};

const uploadInitial = {
  type: 'ANIME',
  title: '',
  description: '',
  genres: [],
  tags: '',
  coverImage: '',
  bannerImage: '',
  officialUrl: '',
  videoUrl: '',
  mangaUrl: '',
  trailerUrl: '',
  season: 'SPRING',
  seasonYear: new Date().getFullYear(),
  releaseDate: '',
  episodes: '',
  chapters: '',
  volumes: '',
  episodeNumber: '',
  chapterNumber: '',
  studios: '',
  rightsNote: '',
  rightsDeclaration: false
};

function joinList(value) {
  if (Array.isArray(value)) return value;
  return String(value || '').split(',').map(item => item.trim()).filter(Boolean);
}

function titleOf(item) {
  return item?.title?.english || item?.title?.romaji || item?.title?.native || 'Untitled';
}

function statusLabel(status) {
  const value = String(status || 'pending').replace(/_/g, ' ');
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export default function CreatorStudio({ currentUser, setPage, onUserUpdate }) {
  const [channel, setChannel] = useState(null);
  const [media, setMedia] = useState([]);
  const [applyForm, setApplyForm] = useState(applyInitial);
  const [uploadForm, setUploadForm] = useState(uploadInitial);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function refresh() {
    if (!currentUser) return;
    setRefreshing(true);
    setError('');
    try {
      const [hub, me] = await Promise.all([api.creatorMe(), api.me()]);
      setChannel(hub.channel || null);
      setMedia(hub.media || []);
      onUserUpdate?.(me.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => { refresh(); }, [currentUser?.id]);

  const stats = useMemo(() => ({
    total: media.length,
    approved: media.filter(item => item.approvalStatus === 'approved').length,
    pending: media.filter(item => item.approvalStatus === 'pending').length,
    rejected: media.filter(item => item.approvalStatus === 'rejected').length
  }), [media]);

  function toggleGenre(target, genre) {
    const setter = target === 'apply' ? setApplyForm : setUploadForm;
    setter(current => ({
      ...current,
      genres: current.genres.includes(genre) ? current.genres.filter(item => item !== genre) : [...current.genres, genre]
    }));
  }

  async function apply(event) {
    event.preventDefault();
    setLoading(true);
    setMessage('');
    setError('');
    try {
      const payload = {
        ...applyForm,
        links: joinList(applyForm.links)
      };
      const result = await api.applyCreator(payload);
      setChannel(result.channel);
      setApplyForm(applyInitial);
      setMessage('Creator Studio application submitted. Admin approval is required before uploads go public.');
      await refresh();
    } catch (err) {
      setError(err.message || 'Creator application failed.');
    } finally {
      setLoading(false);
    }
  }

  async function upload(event) {
    event.preventDefault();
    setLoading(true);
    setMessage('');
    setError('');
    try {
      const payload = {
        ...uploadForm,
        tags: joinList(uploadForm.tags),
        studios: joinList(uploadForm.studios),
        genres: uploadForm.genres,
        seasonYear: Number(uploadForm.seasonYear),
        episodes: Number(uploadForm.episodes) || null,
        chapters: Number(uploadForm.chapters) || null,
        volumes: Number(uploadForm.volumes) || null,
        episodeNumber: Number(uploadForm.episodeNumber) || null,
        chapterNumber: Number(uploadForm.chapterNumber) || null
      };
      await api.uploadCreatorMedia(payload);
      setUploadForm({ ...uploadInitial, type: uploadForm.type, seasonYear: new Date().getFullYear() });
      setMessage('Original work submitted for admin review. It will appear publicly only after approval.');
      await refresh();
    } catch (err) {
      setError(err.message || 'Upload failed.');
    } finally {
      setLoading(false);
    }
  }

  if (!currentUser) {
    return <main className="page-stack"><EmptyState title="Login required" text="Create or login to an AniMatch account before applying for Creator Studio." actionText="Go to login" onAction={() => setPage('auth')} /></main>;
  }

  const isApproved = channel?.status === 'approved';
  const isPending = channel?.status === 'pending';
  const isRejected = channel?.status === 'rejected';

  return (
    <main className="creator-page">
      <section className="creator-hero glass">
        <div>
          <p className="eyebrow">Creator Studio</p>
          <h1>Publish original anime and manga.</h1>
          <p>Creator Studio gives independent creators a channel, upload tools, and a review pipeline. Only original work or content you fully own can be submitted.</p>
          <div className="hero-actions wrap">
            <button className="secondary" onClick={refresh} disabled={refreshing}>{refreshing ? 'Refreshing...' : 'Refresh status'}</button>
            <button className="secondary" onClick={() => setPage('community')}>Open community</button>
          </div>
        </div>
        <div className="creator-status-card glass-soft">
          <span>Status</span>
          <b>{channel ? statusLabel(channel.status) : 'Not applied'}</b>
          <p>{channel?.channelName || 'Apply to create your channel.'}</p>
        </div>
      </section>

      {error && <div className="auth-alert error-alert">{error}</div>}
      {message && <div className="auth-alert success-alert">{message}</div>}

      {!channel && (
        <section className="creator-grid single">
          <form className="admin-form glass" onSubmit={apply}>
            <h2>Apply for Creator Studio</h2>
            <p className="muted-text">Admin will review your application before you can upload public content.</p>

            <label>Channel name</label>
            <input value={applyForm.channelName} onChange={event => setApplyForm(current => ({ ...current, channelName: event.target.value }))} placeholder="Example: Yash Originals" required />

            <label>Channel bio</label>
            <textarea value={applyForm.bio} onChange={event => setApplyForm(current => ({ ...current, bio: event.target.value }))} placeholder="Tell viewers what kind of original work you create." rows="5" />

            <div className="two-col-form">
              <div>
                <label>Avatar URL</label>
                <input value={applyForm.avatarUrl} onChange={event => setApplyForm(current => ({ ...current, avatarUrl: event.target.value }))} placeholder="https://..." />
              </div>
              <div>
                <label>Banner URL</label>
                <input value={applyForm.bannerUrl} onChange={event => setApplyForm(current => ({ ...current, bannerUrl: event.target.value }))} placeholder="https://..." />
              </div>
            </div>

            <label>Main genres</label>
            <div className="filter-row">
              {GENRES.map(genre => <button type="button" key={genre} className={applyForm.genres.includes(genre) ? 'chip active' : 'chip'} onClick={() => toggleGenre('apply', genre)}>{genre}</button>)}
            </div>

            <label>Creator links</label>
            <input value={applyForm.links} onChange={event => setApplyForm(current => ({ ...current, links: event.target.value }))} placeholder="Portfolio, YouTube, Instagram links separated by commas" />

            <label className="check-row">
              <input type="checkbox" checked={applyForm.rightsDeclaration} onChange={event => setApplyForm(current => ({ ...current, rightsDeclaration: event.target.checked }))} required />
              <span>I will upload only my original work or work I have full legal rights to publish on AniMatch.</span>
            </label>

            <button className="primary" disabled={loading}>{loading ? 'Submitting...' : 'Submit creator application'}</button>
          </form>
        </section>
      )}

      {isPending && (
        <section className="profile-card glass">
          <div className="avatar">⌛</div>
          <div>
            <h2>{channel.channelName} is under review</h2>
            <p>Admin needs to approve this creator request. After approval, this page will unlock channel upload tools for original anime and manga.</p>
          </div>
        </section>
      )}

      {isRejected && (
        <section className="profile-card glass">
          <div className="avatar">!</div>
          <div>
            <h2>Creator application rejected</h2>
            <p>{channel.reviewNote || 'Admin rejected this request. Update your creator details and apply again later.'}</p>
          </div>
        </section>
      )}

      {isApproved && (
        <section className="creator-grid">
          <form className="admin-form glass" onSubmit={upload}>
            <h2>Upload original work</h2>
            <p className="muted-text">Submissions stay private until admin approves them.</p>

            <label>Type</label>
            <div className="filter-row">
              {['ANIME', 'MANGA'].map(type => <button type="button" key={type} className={uploadForm.type === type ? 'chip active' : 'chip'} onClick={() => setUploadForm(current => ({ ...current, type }))}>{type}</button>)}
            </div>

            <label>Title</label>
            <input value={uploadForm.title} onChange={event => setUploadForm(current => ({ ...current, title: event.target.value }))} placeholder="Original anime or manga title" required />

            <label>Description</label>
            <textarea value={uploadForm.description} onChange={event => setUploadForm(current => ({ ...current, description: event.target.value }))} placeholder="Story, premise, characters, or episode/chapter summary" rows="5" />

            <label>Genres</label>
            <div className="filter-row">
              {GENRES.map(genre => <button type="button" key={genre} className={uploadForm.genres.includes(genre) ? 'chip active' : 'chip'} onClick={() => toggleGenre('upload', genre)}>{genre}</button>)}
            </div>

            <label>Tags</label>
            <input value={uploadForm.tags} onChange={event => setUploadForm(current => ({ ...current, tags: event.target.value }))} placeholder="School, revenge, magic, time travel" />

            <div className="two-col-form">
              <div>
                <label>Cover image URL</label>
                <input value={uploadForm.coverImage} onChange={event => setUploadForm(current => ({ ...current, coverImage: event.target.value }))} placeholder="https://..." />
              </div>
              <div>
                <label>Banner image URL</label>
                <input value={uploadForm.bannerImage} onChange={event => setUploadForm(current => ({ ...current, bannerImage: event.target.value }))} placeholder="https://..." />
              </div>
            </div>

            <div className="two-col-form">
              <div>
                <label>{uploadForm.type === 'ANIME' ? 'Anime video URL' : 'Manga chapter URL'}</label>
                <input value={uploadForm.type === 'ANIME' ? uploadForm.videoUrl : uploadForm.mangaUrl} onChange={event => setUploadForm(current => uploadForm.type === 'ANIME' ? ({ ...current, videoUrl: event.target.value }) : ({ ...current, mangaUrl: event.target.value }))} placeholder="Private demo URL, YouTube/Vimeo, Drive, or CDN link" />
              </div>
              <div>
                <label>Trailer / preview URL</label>
                <input value={uploadForm.trailerUrl} onChange={event => setUploadForm(current => ({ ...current, trailerUrl: event.target.value }))} placeholder="https://..." />
              </div>
            </div>

            <div className="two-col-form">
              <div>
                <label>Season</label>
                <select value={uploadForm.season} onChange={event => setUploadForm(current => ({ ...current, season: event.target.value }))} disabled={uploadForm.type === 'MANGA'}>
                  {SEASONS.map(season => <option key={season}>{season}</option>)}
                </select>
              </div>
              <div>
                <label>Year</label>
                <input type="number" value={uploadForm.seasonYear} onChange={event => setUploadForm(current => ({ ...current, seasonYear: event.target.value }))} />
              </div>
            </div>

            <div className="three-col-form">
              <div>
                <label>Episodes</label>
                <input type="number" value={uploadForm.episodes} onChange={event => setUploadForm(current => ({ ...current, episodes: event.target.value }))} disabled={uploadForm.type === 'MANGA'} />
              </div>
              <div>
                <label>Chapters</label>
                <input type="number" value={uploadForm.chapters} onChange={event => setUploadForm(current => ({ ...current, chapters: event.target.value }))} disabled={uploadForm.type === 'ANIME'} />
              </div>
              <div>
                <label>{uploadForm.type === 'ANIME' ? 'Episode no.' : 'Chapter no.'}</label>
                <input type="number" value={uploadForm.type === 'ANIME' ? uploadForm.episodeNumber : uploadForm.chapterNumber} onChange={event => setUploadForm(current => uploadForm.type === 'ANIME' ? ({ ...current, episodeNumber: event.target.value }) : ({ ...current, chapterNumber: event.target.value }))} />
              </div>
            </div>

            <label>Studios / authors</label>
            <input value={uploadForm.studios} onChange={event => setUploadForm(current => ({ ...current, studios: event.target.value }))} placeholder="Your studio name or author name" />

            <label>Official URL</label>
            <input value={uploadForm.officialUrl} onChange={event => setUploadForm(current => ({ ...current, officialUrl: event.target.value }))} placeholder="Official creator page or source link" />

            <label>Release date</label>
            <input value={uploadForm.releaseDate} onChange={event => setUploadForm(current => ({ ...current, releaseDate: event.target.value }))} placeholder="2026-07-01" />

            <label>Rights note</label>
            <input value={uploadForm.rightsNote} onChange={event => setUploadForm(current => ({ ...current, rightsNote: event.target.value }))} placeholder="Example: Written, illustrated, and animated by my team." />

            <label className="check-row">
              <input type="checkbox" checked={uploadForm.rightsDeclaration} onChange={event => setUploadForm(current => ({ ...current, rightsDeclaration: event.target.checked }))} required />
              <span>I confirm this upload is original or legally owned by me/my team. It does not contain copyrighted anime, manga, music, characters, or footage without permission.</span>
            </label>

            <button className="primary" disabled={loading}>{loading ? 'Submitting...' : 'Submit for review'}</button>
          </form>

          <section className="admin-list glass">
            <div className="section-heading">
              <div>
                <h2>{channel.channelName}</h2>
                <p>{channel.bio || 'Your approved creator channel.'}</p>
              </div>
            </div>
            <div className="admin-stats creator-mini-stats">
              <div><b>{stats.total}</b><span>Total</span></div>
              <div><b>{stats.approved}</b><span>Approved</span></div>
              <div><b>{stats.pending}</b><span>Pending</span></div>
              <div><b>{stats.rejected}</b><span>Rejected</span></div>
            </div>

            <div className="admin-media-list">
              {media.map(item => (
                <article className="admin-media-card" key={item.id}>
                  {item.coverImage?.medium && <img src={item.coverImage.medium} alt="" />}
                  <div>
                    <b>{titleOf(item)}</b>
                    <span>{item.type} · {statusLabel(item.approvalStatus)} · {item.releaseDate || item.seasonYear || 'Date not set'}</span>
                    <p>{(item.genres || []).join(', ') || 'No genres'}{item.rejectionReason ? ` · ${item.rejectionReason}` : ''}</p>
                  </div>
                </article>
              ))}
              {!media.length && <p>No creator uploads yet. Submit your first original anime or manga from the form.</p>}
            </div>
          </section>
        </section>
      )}
    </main>
  );
}
