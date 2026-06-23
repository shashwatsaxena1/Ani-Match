import React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { api } from '../services/api.js';
import EmptyState from '../components/EmptyState.jsx';

const GENRES = ['Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy', 'Horror', 'Mystery', 'Psychological', 'Romance', 'Sci-Fi', 'Slice of Life', 'Sports', 'Supernatural', 'Thriller'];
const SEASONS = ['WINTER', 'SPRING', 'SUMMER', 'FALL'];

const initialForm = {
  type: 'ANIME',
  title: '',
  description: '',
  genres: [],
  tags: '',
  coverImage: '',
  bannerImage: '',
  officialUrl: '',
  videoUrl: '',
  trailerUrl: '',
  episodeNumber: '',
  episodeTitle: '',
  subtitleLanguages: '',
  dubLanguages: '',
  mangaUrl: '',
  chapterNumber: '',
  chapterTitle: '',
  chapterPages: '',
  readerMode: 'vertical',
  rightsOwner: '',
  licenseStartDate: '',
  licenseEndDate: '',
  licenseTerritory: '',
  licenseType: 'Streaming / reading rights',
  licenseNote: '',
  publishStatus: 'published',
  season: 'SPRING',
  seasonYear: new Date().getFullYear(),
  releaseDate: '',
  episodes: '',
  chapters: '',
  volumes: '',
  studios: '',
  status: 'UPLOADED',
  averageScore: ''
};

function titleOf(item) {
  return item?.title?.english || item?.title?.romaji || item?.title?.native || 'Untitled';
}

function joinList(value) {
  if (Array.isArray(value)) return value;
  return String(value || '').split(',').map(item => item.trim()).filter(Boolean);
}

export default function Admin({ currentUser, setPage }) {
  const [form, setForm] = useState(initialForm);
  const [media, setMedia] = useState([]);
  const [stats, setStats] = useState(null);
  const [filter, setFilter] = useState('ALL');
  const [creatorRequests, setCreatorRequests] = useState([]);
  const [reviewQueue, setReviewQueue] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const isAdmin = ['admin', 'super_admin'].includes(currentUser?.role);

  async function refresh() {
    if (!isAdmin) return;
    try {
      const [mediaResult, statsResult, requestsResult, reviewResult, auditResult] = await Promise.all([
        api.adminMedia(),
        api.adminStats(),
        api.adminCreatorRequests('pending'),
        api.adminContentReview(),
        api.adminAuditLogs()
      ]);
      setMedia(mediaResult.media || []);
      setStats(statsResult.stats || null);
      setCreatorRequests(requestsResult.requests || []);
      setReviewQueue(reviewResult.media || []);
      setAuditLogs(auditResult.logs || []);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => { refresh(); }, [isAdmin]);

  function update(name, value) {
    setForm(current => ({ ...current, [name]: value }));
  }

  function toggleGenre(genre) {
    setForm(current => ({
      ...current,
      genres: current.genres.includes(genre) ? current.genres.filter(item => item !== genre) : [...current.genres, genre]
    }));
  }

  async function upload(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const payload = {
        ...form,
        genres: form.genres,
        tags: joinList(form.tags),
        studios: joinList(form.studios),
        subtitleLanguages: joinList(form.subtitleLanguages),
        dubLanguages: joinList(form.dubLanguages),
        seasonYear: Number(form.seasonYear),
        episodes: Number(form.episodes) || null,
        chapters: Number(form.chapters) || null,
        volumes: Number(form.volumes) || null,
        averageScore: Number(form.averageScore) || null
      };
      await api.uploadMedia(payload);
      setMessage(`${form.type === 'MANGA' ? 'Manga' : 'Anime'} uploaded successfully.`);
      setForm({ ...initialForm, type: form.type, seasonYear: new Date().getFullYear() });
      await refresh();
    } catch (err) {
      setError(err.message || 'Upload failed');
    } finally {
      setLoading(false);
    }
  }


  async function reviewCreator(id, decision) {
    setReviewing(true);
    setError('');
    setMessage('');
    try {
      const reason = decision === 'rejected' ? window.prompt('Reason for rejecting this creator request?') || 'Creator request rejected.' : '';
      await api.reviewCreatorRequest(id, { decision, reason });
      setMessage(decision === 'approved' ? 'Creator request approved.' : 'Creator request rejected.');
      await refresh();
    } catch (err) {
      setError(err.message || 'Creator review failed.');
    } finally {
      setReviewing(false);
    }
  }

  async function reviewMedia(id, decision) {
    setReviewing(true);
    setError('');
    setMessage('');
    try {
      const reason = decision === 'rejected' ? window.prompt('Reason for rejecting this upload?') || 'Content rejected by admin review.' : '';
      await api.reviewCreatorMedia(id, { decision, reason });
      setMessage(decision === 'approved' ? 'Creator upload approved and published.' : 'Creator upload rejected.');
      await refresh();
    } catch (err) {
      setError(err.message || 'Content review failed.');
    } finally {
      setReviewing(false);
    }
  }

  const filteredMedia = useMemo(() => media.filter(item => filter === 'ALL' || item.type === filter), [media, filter]);

  if (!currentUser) {
    return <main className="page-stack"><EmptyState title="Admin login required" text="Login with the admin account to upload anime and manga." actionText="Go to login" onAction={() => setPage('auth')} /></main>;
  }

  if (!isAdmin) {
    return <main className="page-stack"><EmptyState title="Admin only" text="Your current account is a normal user account. Admin upload tools are hidden for safety." actionText="Back home" onAction={() => setPage('home')} /></main>;
  }

  return (
    <main className="admin-page">
      <section className="admin-hero glass">
        <div>
          <p className="eyebrow">Admin Dashboard</p>
          <h1>Upload anime and manga.</h1>
          <p>Admin uploads are saved in the backend JSON database and appear in search, trending, seasonal rows, and recommendations when genres match.</p>
        </div>
        <div className="admin-stats">
          <div><b>{stats?.total ?? 0}</b><span>Total uploads</span></div>
          <div><b>{stats?.anime ?? 0}</b><span>Anime</span></div>
          <div><b>{stats?.manga ?? 0}</b><span>Manga</span></div>
          <div><b>{stats?.officialLicensed ?? 0}</b><span>Licensed</span></div>
          <div><b>{stats?.streamReady ?? 0}</b><span>Stream ready</span></div>
          <div><b>{stats?.readerReady ?? 0}</b><span>Reader ready</span></div>
          <div><b>{stats?.pendingCreators ?? 0}</b><span>Creator requests</span></div>
          <div><b>{stats?.pendingCreatorUploads ?? 0}</b><span>Upload reviews</span></div>
        </div>
      </section>

      <section className="admin-grid">
        <form className="admin-form glass" onSubmit={upload}>
          <h2>New upload</h2>
          {error && <div className="auth-alert error-alert">{error}</div>}
          {message && <div className="auth-alert success-alert">{message}</div>}

          <label>Type</label>
          <div className="filter-row">
            {['ANIME', 'MANGA'].map(type => <button type="button" key={type} className={form.type === type ? 'chip active' : 'chip'} onClick={() => update('type', type)}>{type}</button>)}
          </div>

          <label>Name</label>
          <input value={form.title} onChange={event => update('title', event.target.value)} placeholder="Anime or manga name" required />

          <label>Description</label>
          <textarea value={form.description} onChange={event => update('description', event.target.value)} placeholder="Story, premise, or admin notes" rows="5" />

          <label>Genres</label>
          <div className="filter-row">
            {GENRES.map(genre => <button type="button" key={genre} className={form.genres.includes(genre) ? 'chip active' : 'chip'} onClick={() => toggleGenre(genre)}>{genre}</button>)}
          </div>

          <label>Tags</label>
          <input value={form.tags} onChange={event => update('tags', event.target.value)} placeholder="Demon, School, Time Travel" />

          <div className="two-col-form">
            <div>
              <label>Cover image URL</label>
              <input value={form.coverImage} onChange={event => update('coverImage', event.target.value)} placeholder="https://..." />
            </div>
            <div>
              <label>Banner image URL</label>
              <input value={form.bannerImage} onChange={event => update('bannerImage', event.target.value)} placeholder="https://..." />
            </div>
          </div>

          <div className="two-col-form">
            <div>
              <label>Season</label>
              <select value={form.season} onChange={event => update('season', event.target.value)} disabled={form.type === 'MANGA'}>
                {SEASONS.map(season => <option key={season}>{season}</option>)}
              </select>
            </div>
            <div>
              <label>Season / release year</label>
              <input type="number" value={form.seasonYear} onChange={event => update('seasonYear', event.target.value)} />
            </div>
          </div>

          <div className="three-col-form">
            <div>
              <label>Episodes</label>
              <input type="number" value={form.episodes} onChange={event => update('episodes', event.target.value)} disabled={form.type === 'MANGA'} />
            </div>
            <div>
              <label>Chapters</label>
              <input type="number" value={form.chapters} onChange={event => update('chapters', event.target.value)} disabled={form.type === 'ANIME'} />
            </div>
            <div>
              <label>Score</label>
              <input type="number" value={form.averageScore} onChange={event => update('averageScore', event.target.value)} min="0" max="100" />
            </div>
          </div>

          <label>Studios / authors</label>
          <input value={form.studios} onChange={event => update('studios', event.target.value)} placeholder="MAPPA, Ufotable, Eiichiro Oda" />

          <label>Official URL</label>
          <input value={form.officialUrl} onChange={event => update('officialUrl', event.target.value)} placeholder="Legal official site or streaming/info link" />

          <label>Release date</label>
          <input value={form.releaseDate} onChange={event => update('releaseDate', event.target.value)} placeholder="2026-07-01" />

          <div className="form-divider"><span>Official license details</span></div>
          <div className="two-col-form">
            <div>
              <label>Rights / license owner</label>
              <input value={form.rightsOwner} onChange={event => update('rightsOwner', event.target.value)} placeholder="Studio, publisher, distributor, or rights holder" />
            </div>
            <div>
              <label>Territory / region</label>
              <input value={form.licenseTerritory} onChange={event => update('licenseTerritory', event.target.value)} placeholder="India, Worldwide, South Asia" />
            </div>
          </div>
          <div className="three-col-form">
            <div>
              <label>License start</label>
              <input value={form.licenseStartDate} onChange={event => update('licenseStartDate', event.target.value)} placeholder="2026-07-01" />
            </div>
            <div>
              <label>License end</label>
              <input value={form.licenseEndDate} onChange={event => update('licenseEndDate', event.target.value)} placeholder="2027-07-01" />
            </div>
            <div>
              <label>Publish status</label>
              <select value={form.publishStatus} onChange={event => update('publishStatus', event.target.value)}>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="hidden">Hidden</option>
                <option value="scheduled">Scheduled</option>
              </select>
            </div>
          </div>
          <label>License note</label>
          <textarea value={form.licenseNote} onChange={event => update('licenseNote', event.target.value)} placeholder="Internal note: contract number, platform rights, allowed languages, renewal reminder..." rows="3" />

          {form.type === 'ANIME' ? (
            <div className="stream-upload-box">
              <div className="form-divider"><span>Anime streaming file/link</span></div>
              <div className="two-col-form">
                <div>
                  <label>Episode number</label>
                  <input type="number" value={form.episodeNumber} onChange={event => update('episodeNumber', event.target.value)} placeholder="1" />
                </div>
                <div>
                  <label>Episode title</label>
                  <input value={form.episodeTitle} onChange={event => update('episodeTitle', event.target.value)} placeholder="The beginning" />
                </div>
              </div>
              <label>Video URL</label>
              <input value={form.videoUrl} onChange={event => update('videoUrl', event.target.value)} placeholder="https://.../episode-1.mp4 or HLS URL" />
              <label>Trailer URL</label>
              <input value={form.trailerUrl} onChange={event => update('trailerUrl', event.target.value)} placeholder="https://.../trailer.mp4" />
              <div className="two-col-form">
                <div>
                  <label>Subtitle languages</label>
                  <input value={form.subtitleLanguages} onChange={event => update('subtitleLanguages', event.target.value)} placeholder="English, Hindi, Japanese" />
                </div>
                <div>
                  <label>Dub languages</label>
                  <input value={form.dubLanguages} onChange={event => update('dubLanguages', event.target.value)} placeholder="Hindi, English" />
                </div>
              </div>
            </div>
          ) : (
            <div className="stream-upload-box">
              <div className="form-divider"><span>Manga reader file/link</span></div>
              <div className="two-col-form">
                <div>
                  <label>Chapter number</label>
                  <input type="number" value={form.chapterNumber} onChange={event => update('chapterNumber', event.target.value)} placeholder="1" />
                </div>
                <div>
                  <label>Chapter title</label>
                  <input value={form.chapterTitle} onChange={event => update('chapterTitle', event.target.value)} placeholder="Chapter title" />
                </div>
              </div>
              <label>PDF / chapter URL</label>
              <input value={form.mangaUrl} onChange={event => update('mangaUrl', event.target.value)} placeholder="https://.../chapter-1.pdf" />
              <label>Chapter image URLs</label>
              <textarea value={form.chapterPages} onChange={event => update('chapterPages', event.target.value)} placeholder="Add one image URL per line for vertical reader mode" rows="5" />
              <label>Reader mode</label>
              <select value={form.readerMode} onChange={event => update('readerMode', event.target.value)}>
                <option value="vertical">Vertical webtoon reader</option>
                <option value="page">Page-by-page reader</option>
              </select>
            </div>
          )}

          <button className="primary" disabled={loading}>{loading ? 'Uploading...' : `Upload ${form.type}`}</button>
        </form>

        <section className="admin-list glass">
          <div className="section-heading">
            <div><h2>Uploaded library</h2><p>Filter admin-added anime and manga.</p></div>
            <div className="filter-row">
              {['ALL', 'ANIME', 'MANGA'].map(type => <button key={type} className={filter === type ? 'chip active' : 'chip'} onClick={() => setFilter(type)}>{type}</button>)}
            </div>
          </div>

          <div className="admin-media-list">
            {filteredMedia.map(item => (
              <article className="admin-media-card" key={item.id}>
                {item.coverImage?.medium && <img src={item.coverImage.medium} alt="" />}
                <div>
                  <b>{titleOf(item)}</b>
                  <div className="badge-row"><span className={item.contentKind === 'OFFICIAL_LICENSED' ? 'content-badge official' : 'content-badge creator'}>{item.contentBadge || 'Official Licensed'}</span><span className="content-badge muted">{item.publishStatus || 'published'}</span></div>
                  <span>{item.type} · {item.season ? `${item.season} ${item.seasonYear}` : item.seasonYear || 'Year NA'}</span>
                  <p>{(item.genres || []).join(', ') || 'No genres'} · {item.releaseDate || 'Date not set'}</p>
                  <small>{item.type === 'ANIME' ? (item.videoUrl || 'No video URL yet') : (item.mangaUrl || item.chapterList?.[0]?.pageUrls?.length ? 'Reader pages added' : 'No manga reader URL yet')}</small>
                </div>
              </article>
            ))}
            {!filteredMedia.length && <p>No uploads yet. Add your first anime or manga from the form.</p>}
          </div>
        </section>
      </section>

      <section className="review-grid">
        <section className="admin-list glass">
          <div className="section-heading">
            <div>
              <h2>Creator requests</h2>
              <p>Approve users before they can upload original anime or manga.</p>
            </div>
          </div>
          <div className="admin-media-list">
            {creatorRequests.map(request => (
              <article className="review-card" key={request.id}>
                {request.avatarUrl ? <img src={request.avatarUrl} alt="" /> : <div className="review-avatar">C</div>}
                <div>
                  <b>{request.channelName}</b>
                  <span>{request.ownerName} · {request.ownerEmail}</span>
                  <p>{request.bio || 'No bio provided.'}</p>
                  <small>{(request.genres || []).join(', ') || 'No genres'} · Rights confirmed: {request.rightsDeclaration ? 'Yes' : 'No'}</small>
                </div>
                <div className="review-actions">
                  <button className="primary" disabled={reviewing} onClick={() => reviewCreator(request.id, 'approved')}>Approve</button>
                  <button className="secondary danger-button" disabled={reviewing} onClick={() => reviewCreator(request.id, 'rejected')}>Reject</button>
                </div>
              </article>
            ))}
            {!creatorRequests.length && <p>No pending creator requests.</p>}
          </div>
        </section>

        <section className="admin-list glass">
          <div className="section-heading">
            <div>
              <h2>Creator content review</h2>
              <p>Only approved original work becomes public in AniMatch.</p>
            </div>
          </div>
          <div className="admin-media-list">
            {reviewQueue.map(item => (
              <article className="review-card" key={item.id}>
                {item.coverImage?.medium ? <img src={item.coverImage.medium} alt="" /> : <div className="review-avatar">M</div>}
                <div>
                  <b>{titleOf(item)}</b>
                  <span>{item.type} · {item.creatorChannelName || 'Creator'} · {item.releaseDate || item.seasonYear || 'Date not set'}</span>
                  <p>{(item.genres || []).join(', ') || 'No genres'} · {item.rightsNote || 'Original-work declaration submitted.'}</p>
                  <small>{item.videoUrl || item.mangaUrl || item.officialUrl || 'No media URL added'}</small>
                </div>
                <div className="review-actions">
                  <button className="primary" disabled={reviewing} onClick={() => reviewMedia(item.id, 'approved')}>Publish</button>
                  <button className="secondary danger-button" disabled={reviewing} onClick={() => reviewMedia(item.id, 'rejected')}>Reject</button>
                </div>
              </article>
            ))}
            {!reviewQueue.length && <p>No pending creator uploads.</p>}
          </div>
        </section>
      </section>

      <section className="admin-list glass audit-panel">
        <div className="section-heading">
          <div>
            <h2>Security audit logs</h2>
            <p>Important admin, login, creator, and content actions are recorded here.</p>
          </div>
        </div>
        <div className="admin-media-list">
          {auditLogs.map(log => (
            <article className="review-card" key={log.id}>
              <div className="review-avatar">S</div>
              <div>
                <b>{log.action}</b>
                <span>{log.actorEmail || log.actorId || 'System'} · {new Date(log.createdAt).toLocaleString()}</span>
                <p>{log.entityType || 'event'} {log.entityId ? `· ${log.entityId}` : ''}</p>
                <small>{log.ip || 'IP unavailable'} · {log.status || 'success'}</small>
              </div>
            </article>
          ))}
          {!auditLogs.length && <p>No audit logs yet.</p>}
        </div>
      </section>

    </main>
  );
}
