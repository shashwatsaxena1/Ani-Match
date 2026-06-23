# AniMatch Production Foundation - V.1.01.1

AniMatch is an anime and manga platform with licensed streaming/reading, anime discovery, AI recommendations, user accounts, community rooms, admin controls, and Creator Studio for original creator work. This version starts the shift from demo MVP to production foundation by hardening authentication, sessions, roles, rate limits, security headers, and admin audit logs.

## What is included

- React + Vite frontend
- Express backend API proxy
- AniList GraphQL integration for anime discovery data
- Jikan/MyAnimeList news integration for anime news details when available
- Trending, popular, seasonal, search, and detail pages
- **Streaming Library** page for official licensed anime and manga added by admin
- **Anime episode player** for admin/creator uploads with a video URL
- **Manga reader** for admin/creator uploads with PDF URL or page image URLs
- Clear content badges: **Official Licensed** and **Creator Original**
- Anime detail pages with synopsis, ratings, episodes, studios, characters, related anime, news, and availability details
- Production-style login/signup flow with stronger password rules and development email verification code
- Favorite genre, favorite anime, and favorite manga onboarding
- User activity tracking for views, searches, watchlist actions, favorites, ratings, chatbot prompts, community joins, episode selection, and manga chapter selection
- For You page with same-genre recommendations based on activity
- Watchlist, favorites, watch history, and local ratings
- Community anime rooms with shared backend chat
- Advanced multilingual AniBot recommendation chatbot, no paid API key required
- Admin dashboard for uploading licensed anime/manga, reviewing creator uploads, and viewing security audit logs
- Admin license fields: rights owner, territory, license start/end, license notes, publish status
- Admin anime streaming fields: episode number, episode title, video URL, trailer URL, subtitles, dubs
- Admin manga reader fields: chapter number, chapter title, PDF/chapter URL, page image URLs, reader mode
- Creator Studio for original-work channels and original anime/manga submissions
- Dark/light mode toggle in the navbar
- AniBot understands Hindi, English, and Hinglish, detects mood, genres, reference anime, episode limits, avoid rules like no cringe/no gore, and can use logged-in user activity/preferences

## AniBot language examples

AniBot can understand and reply naturally in English, Hindi, and Hinglish. Try prompts like:

```txt
Mujhe dark anime chahiye under 30 episodes
Death Note jaisa kuch recommend karo
मुझे emotional anime चाहिए जो rula de
I want romance but not cringe
Jujutsu Kaisen ke baad kya dekhu?
No gore, short thriller anime suggest karo
```

It detects:

```txt
Language: Hindi / English / Hinglish
Intent: greeting, help, thanks, recommendation
Mood: dark, sad, romance, action, comedy, mystery, fantasy, horror, sports, sci-fi
Reference anime: anime like X / X ke baad kya dekhu
Episode limit: under 30, short, weekend binge
Avoid rules: no cringe, no gore, no romance, not too long
Personal taste: favorite genres and activity profile for logged-in users
```

AniBot uses AniList when available and includes an offline fallback recommendation list when the API cannot be reached during development.

## Content model

AniMatch now supports two public content types:

1. **Official Licensed** — admin-uploaded anime/manga for which you have streaming/reading rights.
2. **Creator Original** — creator-uploaded original work that becomes public only after admin approval.

Copyrighted anime/manga should be uploaded only after you have the proper rights/license. Creator Studio remains separate and should accept only original or fully-owned work.

## Theme system

AniMatch includes a visible theme toggle button in the header.

- Light mode: white + soft red gradient background, red accent buttons, and dark readable text.
- Dark mode: matte black background, white text, and neon-glow headings.
- The selected theme is saved in localStorage as `animatch.theme`.

## Phase 1 production foundation added

This build adds the first production-security layer:

- HTTP-only auth cookies alongside compatibility access tokens
- Access token + refresh token session model
- Refresh token rotation
- Logout session revocation
- Stronger password rules: 10+ characters, uppercase, lowercase, number, symbol
- Login rate limiting and auth request rate limiting
- Temporary account lock after repeated failed logins
- Role model: user, creator, moderator, admin, super_admin
- Super Admin default account
- Admin-only route protection
- Security headers
- CORS allowlist with credentials support
- Admin security audit logs
- PostgreSQL schema blueprint in `server/database/schema.sql`

Important: local development still uses JSON files so the app remains easy to run. For real launch, migrate these models to PostgreSQL using the included schema. Do not launch licensed streaming with JSON files as the permanent database.

## Setup

Install Node.js LTS. Node.js v24 LTS is recommended for this project.

```bash
cd animatch
npm install
npm run install:all
npm run dev
```

Then open:

```txt
Frontend: http://localhost:5173
Backend:  http://localhost:5000
```


## Download app / PWA install

The homepage now includes a **Download / Install App** section at the bottom. AniMatch has basic PWA support:

- Web app manifest
- App icons
- Service worker
- Browser install prompt support
- Favicon added

On supported browsers like Chrome and Edge, clicking **Download / Install App** opens the app install prompt. If the prompt is not available yet, use the browser menu: **⋮ → Cast, save and share → Install page/app**.

## Super Admin login

```txt
Email: admin@animatch.local
Password: Admin@12345
```

Admin logs in through the normal Login page. The Admin option appears only for admin/super_admin users. Change `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `AUTH_SECRET` before production deployment.

## How to add licensed streaming anime

```txt
Login as admin
↓
Open Admin
↓
Choose ANIME
↓
Add title, description, genres, images, season/year
↓
Add rights owner, territory, license start/end
↓
Add episode number, episode title, video URL, subtitle/dub languages
↓
Set publish status to Published
↓
Upload
↓
Open Stream page or the anime detail page to watch
```

## How to add licensed manga

```txt
Login as admin
↓
Open Admin
↓
Choose MANGA
↓
Add title, description, genres, images, release year
↓
Add rights owner, territory, license start/end
↓
Add chapter number, chapter title
↓
Add PDF/chapter URL OR page image URLs, one image URL per line
↓
Upload
↓
Open Stream page or manga detail page to read
```

## Creator Studio flow

```txt
Normal user signs up
↓
User applies to Become Creator
↓
Admin approves creator request
↓
Creator opens Creator Studio
↓
Creator uploads original anime/manga
↓
Admin approves or rejects upload
```

## Folder structure

```txt
animatch/
├── client/       React frontend
├── server/       Express backend
└── README.md
```

## Recommended next upgrades

- Fully migrate JSON storage to PostgreSQL/Prisma
- Add real SMTP email sending for verification codes
- Add password reset flow
- Add Socket.IO for real-time community chat
- Add proper cloud storage for licensed and creator video/manga files
- Add HLS transcoding, CDN delivery, signed URLs, and DRM/watermarking for production streaming
- Add moderation/reporting tools for creator and community content


## Windows npm install fix

This ZIP intentionally does not include package-lock.json files so npm will download packages from the public npm registry. If npm install fails after a previous attempt, delete node_modules and run:

```powershell
Remove-Item -Recurse -Force node_modules -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force client\node_modules -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force server\node_modules -ErrorAction SilentlyContinue
npm config set registry https://registry.npmjs.org/
npm cache clean --force
npm install
npm run install:all
npm run dev
```

## Latest update: Manga homepage + manga links

- Homepage now includes **Top Manga** and **Recommended Manga** sections.
- Homepage now includes **Recommended Anime**.
- Anime and manga rows have **See more anime** / **See more manga** buttons.
- See-more buttons open dedicated anime/manga browse pages.
- Anime detail pages now show a **For manga** block under **Rights & Availability** when AniList has related manga pages.
- The Stream page intro line about admin uploads was removed.
