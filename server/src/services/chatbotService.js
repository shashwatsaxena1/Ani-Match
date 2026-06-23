import { findAnimeByTitle, searchAnime } from './anilistService.js';
import { buildGenreProfile, getUserActivity } from './activityService.js';

const moodProfiles = [
  {
    key: 'dark',
    label: { en: 'dark/intense', hi: 'dark aur intense', hinglish: 'dark/intense' },
    words: ['dark', 'serious', 'grim', 'intense', 'violent', 'brutal', 'mature', 'andhera', 'dark anime', 'khooni', 'dangerous', 'heavy', 'gambhir', 'teekha'],
    genres: ['Thriller', 'Psychological'],
    tags: ['Survival', 'Anti-Hero', 'Crime']
  },
  {
    key: 'sad',
    label: { en: 'emotional/sad', hi: 'emotional aur dard bhara', hinglish: 'emotional/sad' },
    words: ['sad', 'emotional', 'cry', 'tear', 'depressing', 'heartbreaking', 'painful', 'dard', 'dukhi', 'rona', 'rula', 'aansu', 'senti', 'emotional anime', 'dil todne wala'],
    genres: ['Drama', 'Romance'],
    tags: ['Tragedy', 'Coming of Age']
  },
  {
    key: 'romance',
    label: { en: 'romance', hi: 'romance/pyaar', hinglish: 'romance/pyaar' },
    words: ['romance', 'romantic', 'love', 'couple', 'cute', 'wholesome', 'pyaar', 'pyar', 'ishq', 'prem', 'relationship', 'crush'],
    genres: ['Romance', 'Slice of Life'],
    tags: ['School', 'Coming of Age']
  },
  {
    key: 'action',
    label: { en: 'action/fights', hi: 'action aur ladai', hinglish: 'action/ladai' },
    words: ['action', 'fight', 'battle', 'hype', 'power', 'shonen', 'shounen', 'martial', 'ladai', 'ladhai', 'maar dhaad', 'maardhaad', 'jang', 'jung', 'yudh', 'dhamakedar', 'powerful'],
    genres: ['Action', 'Adventure'],
    tags: ['Super Power', 'Swordplay']
  },
  {
    key: 'comedy',
    label: { en: 'comedy/light', hi: 'comedy aur halka feel', hinglish: 'comedy/chill' },
    words: ['funny', 'comedy', 'light', 'chill', 'relax', 'happy', 'majedar', 'mazedar', 'hasi', 'hasna', 'halka', 'sukoon', 'chill anime', 'timepass'],
    genres: ['Comedy', 'Slice of Life'],
    tags: ['Parody']
  },
  {
    key: 'mystery',
    label: { en: 'mystery/suspense', hi: 'raaz aur suspense', hinglish: 'mystery/suspense' },
    words: ['mystery', 'detective', 'crime', 'mind game', 'mindgame', 'suspense', 'thriller', 'raaz', 'rahasya', 'dimag', 'dimaag', 'detective', 'case', 'twist'],
    genres: ['Mystery', 'Psychological'],
    tags: ['Detective', 'Crime']
  },
  {
    key: 'fantasy',
    label: { en: 'fantasy/adventure', hi: 'fantasy aur adventure', hinglish: 'fantasy/adventure' },
    words: ['fantasy', 'magic', 'isekai', 'world', 'adventure', 'demon', 'jadoo', 'jadui', 'naya world', 'dusri duniya', 'monster', 'magic anime'],
    genres: ['Fantasy', 'Adventure'],
    tags: ['Magic', 'Isekai']
  },
  {
    key: 'horror',
    label: { en: 'horror/scary', hi: 'horror aur darr', hinglish: 'horror/darr' },
    words: ['horror', 'scary', 'creepy', 'ghost', 'paranormal', 'darr', 'daravna', 'bhoot', 'aatma', 'haunted'],
    genres: ['Horror', 'Thriller'],
    tags: ['Ghost', 'Survival']
  },
  {
    key: 'sports',
    label: { en: 'sports/team energy', hi: 'sports aur team spirit', hinglish: 'sports/team energy' },
    words: ['sports', 'sport', 'team', 'volleyball', 'football', 'basketball', 'khel', 'match', 'tournament', 'cricket', 'haikyuu', 'blue lock'],
    genres: ['Sports'],
    tags: ['Team Sports']
  },
  {
    key: 'sci-fi',
    label: { en: 'sci-fi/future', hi: 'sci-fi aur future', hinglish: 'sci-fi/future' },
    words: ['sci-fi', 'science fiction', 'future', 'robot', 'cyberpunk', 'space', 'ai', 'technology', 'time travel', 'samay yatra', 'future anime'],
    genres: ['Sci-Fi'],
    tags: ['Cyberpunk', 'Time Manipulation']
  },
  {
    key: 'beginner',
    label: { en: 'beginner-friendly', hi: 'beginner-friendly', hinglish: 'beginner-friendly' },
    words: ['beginner', 'new', 'starter', 'first anime', 'friend', 'pehli anime', 'naya hu', 'naya hoon', 'start karna', 'shuru', 'easy anime'],
    genres: ['Action', 'Comedy'],
    tags: []
  }
];

const knownTitles = [
  'Death Note', 'Attack on Titan', 'Jujutsu Kaisen', 'Demon Slayer', 'Naruto', 'One Piece', 'Bleach', 'Solo Leveling',
  'Your Name', 'A Silent Voice', 'Your Lie in April', 'Horimiya', 'Haikyuu', 'Blue Lock', 'Monster', 'Code Geass',
  'Steins Gate', 'Chainsaw Man', 'Tokyo Ghoul', 'One Punch Man', 'Mob Psycho', 'Vinland Saga', 'Frieren', 'Erased',
  'Spy x Family', 'Fullmetal Alchemist Brotherhood', 'Hunter x Hunter', 'Black Clover', 'Berserk', 'Cowboy Bebop', 'Violet Evergarden'
];

const fallbackCatalog = [
  { id: 'fallback-naruto', title: 'Naruto', genres: ['Action', 'Adventure', 'Comedy'], episodes: 220, averageScore: 80 },
  { id: 'fallback-naruto-shippuden', title: 'Naruto: Shippuden', genres: ['Action', 'Adventure', 'Drama'], episodes: 500, averageScore: 83 },
  { id: 'fallback-one-piece', title: 'One Piece', genres: ['Action', 'Adventure', 'Fantasy'], episodes: 1000, averageScore: 88 },
  { id: 'fallback-attack-on-titan', title: 'Attack on Titan', genres: ['Action', 'Drama', 'Fantasy'], episodes: 25, averageScore: 86 },
  { id: 'fallback-bleach', title: 'Bleach', genres: ['Action', 'Adventure', 'Supernatural'], episodes: 366, averageScore: 78 },
  { id: 'fallback-black-clover', title: 'Black Clover', genres: ['Action', 'Comedy', 'Fantasy'], episodes: 170, averageScore: 77 },
  { id: 'fallback-hunter-x-hunter', title: 'Hunter x Hunter', genres: ['Action', 'Adventure', 'Fantasy'], episodes: 148, averageScore: 88 },
  { id: 'fallback-death-note', title: 'Death Note', genres: ['Mystery', 'Psychological', 'Thriller'], episodes: 37, averageScore: 84 },
  { id: 'fallback-monster', title: 'Monster', genres: ['Mystery', 'Psychological', 'Drama'], episodes: 74, averageScore: 88 },
  { id: 'fallback-code-geass', title: 'Code Geass', genres: ['Action', 'Drama', 'Sci-Fi'], episodes: 25, averageScore: 85 },
  { id: 'fallback-jujutsu-kaisen', title: 'Jujutsu Kaisen', genres: ['Action', 'Supernatural'], episodes: 24, averageScore: 84 },
  { id: 'fallback-demon-slayer', title: 'Demon Slayer', genres: ['Action', 'Adventure', 'Supernatural'], episodes: 26, averageScore: 83 },
  { id: 'fallback-your-name', title: 'Your Name', genres: ['Romance', 'Drama', 'Supernatural'], episodes: 1, averageScore: 86 },
  { id: 'fallback-silent-voice', title: 'A Silent Voice', genres: ['Drama', 'Romance'], episodes: 1, averageScore: 87 },
  { id: 'fallback-violet-evergarden', title: 'Violet Evergarden', genres: ['Drama', 'Slice of Life'], episodes: 13, averageScore: 85 },
  { id: 'fallback-horimiya', title: 'Horimiya', genres: ['Romance', 'Comedy', 'Slice of Life'], episodes: 13, averageScore: 81 },
  { id: 'fallback-kaguya-sama', title: 'Kaguya-sama: Love is War', genres: ['Romance', 'Comedy'], episodes: 12, averageScore: 84 },
  { id: 'fallback-haikyuu', title: 'Haikyuu!!', genres: ['Sports', 'Comedy', 'Drama'], episodes: 25, averageScore: 84 },
  { id: 'fallback-blue-lock', title: 'Blue Lock', genres: ['Sports', 'Action'], episodes: 24, averageScore: 79 },
  { id: 'fallback-frieren', title: 'Frieren: Beyond Journey’s End', genres: ['Fantasy', 'Adventure', 'Drama'], episodes: 28, averageScore: 89 },
  { id: 'fallback-made-in-abyss', title: 'Made in Abyss', genres: ['Adventure', 'Fantasy', 'Mystery'], episodes: 13, averageScore: 84 },
  { id: 'fallback-erased', title: 'Erased', genres: ['Mystery', 'Drama', 'Thriller'], episodes: 12, averageScore: 82 },
  { id: 'fallback-psycho-pass', title: 'Psycho-Pass', genres: ['Sci-Fi', 'Thriller', 'Psychological'], episodes: 22, averageScore: 82 },
  { id: 'fallback-another', title: 'Another', genres: ['Horror', 'Mystery', 'Thriller'], episodes: 12, averageScore: 72 },
  { id: 'fallback-mob-psycho', title: 'Mob Psycho 100', genres: ['Action', 'Comedy', 'Supernatural'], episodes: 12, averageScore: 85 }
];

function placeholderCover(title) {
  const safeTitle = String(title || 'AniMatch').replace(/[<&>]/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="620" viewBox="0 0 420 620"><defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#1a1a1d"/><stop offset=".55" stop-color="#6d28d9"/><stop offset="1" stop-color="#00e5ff"/></linearGradient></defs><rect width="420" height="620" rx="32" fill="url(#g)"/><circle cx="330" cy="92" r="74" fill="rgba(255,255,255,.16)"/><text x="32" y="520" font-family="Arial, sans-serif" font-size="38" font-weight="900" fill="white">${safeTitle.slice(0, 20)}</text><text x="32" y="565" font-family="Arial, sans-serif" font-size="24" fill="rgba(255,255,255,.82)">AniMatch</text></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function fallbackRecommendations({ genreIn = [], maxEpisodes = null, referenceAnime = null } = {}) {
  const genres = new Set((genreIn || []).map(String));
  const scored = fallbackCatalog
    .filter(item => !maxEpisodes || !item.episodes || item.episodes < maxEpisodes)
    .map(item => {
      const overlap = item.genres.filter(genre => genres.has(genre)).length;
      const refOverlap = referenceAnime?.genres ? item.genres.filter(genre => referenceAnime.genres.includes(genre)).length : 0;
      return { item, score: overlap * 5 + refOverlap * 4 + (item.averageScore || 0) / 20 };
    })
    .sort((a, b) => b.score - a.score || b.item.averageScore - a.item.averageScore)
    .map(({ item }) => ({
      ...item,
      title: { english: item.title, romaji: item.title, native: item.title },
      coverImage: { extraLarge: placeholderCover(item.title), large: placeholderCover(item.title), medium: placeholderCover(item.title) },
      bannerImage: null,
      meanScore: item.averageScore,
      description: `${item.title} is included in AniBot's offline fallback recommendation list.`
    }));
  return scored.slice(0, 12);
}

const genreAliases = [
  { genre: 'Action', words: ['action', 'fight', 'battle', 'shonen', 'shounen', 'ladai', 'ladhai', 'maar dhaad', 'dhamakedar'] },
  { genre: 'Adventure', words: ['adventure', 'journey', 'safar', 'explore', 'yatra'] },
  { genre: 'Comedy', words: ['comedy', 'funny', 'hasi', 'majedar', 'mazedar', 'chill'] },
  { genre: 'Drama', words: ['drama', 'emotional', 'dard', 'sad', 'rona', 'senti'] },
  { genre: 'Fantasy', words: ['fantasy', 'magic', 'jadoo', 'jadui', 'isekai', 'demon'] },
  { genre: 'Horror', words: ['horror', 'scary', 'darr', 'daravna', 'bhoot'] },
  { genre: 'Mystery', words: ['mystery', 'raaz', 'rahasya', 'detective', 'case'] },
  { genre: 'Psychological', words: ['psychological', 'mind game', 'mindgame', 'dimag', 'dimaag', 'mental'] },
  { genre: 'Romance', words: ['romance', 'love', 'pyaar', 'pyar', 'ishq', 'couple'] },
  { genre: 'Sci-Fi', words: ['sci-fi', 'science fiction', 'future', 'robot', 'space', 'technology'] },
  { genre: 'Slice of Life', words: ['slice of life', 'school life', 'daily life', 'sukoon', 'calm', 'cozy'] },
  { genre: 'Sports', words: ['sports', 'khel', 'football', 'volleyball', 'basketball', 'team'] },
  { genre: 'Supernatural', words: ['supernatural', 'paranormal', 'ghost', 'spirit', 'aatma'] },
  { genre: 'Thriller', words: ['thriller', 'suspense', 'tense', 'dark'] }
];

const avoidMap = [
  { words: ['no gore', 'without gore', 'less gore', 'blood kam', 'zyaada blood nahi', 'zyada blood nahi', 'violent nahi'], genres: ['Horror'], tags: ['Gore', 'Body Horror'] },
  { words: ['not cringe', 'no cringe', 'cringe nahi', 'over romance nahi', 'too cheesy nahi'], tags: ['Love Triangle'] },
  { words: ['no romance', 'romance nahi', 'without romance'], genres: ['Romance'] },
  { words: ['not too long', 'long nahi', 'lamba nahi', 'one piece jaisa lamba nahi'], maxEpisodes: 50 },
  { words: ['no horror', 'horror nahi', 'darr nahi'], genres: ['Horror'] }
];

function uniq(list) {
  return [...new Set(list.filter(Boolean))];
}

function normalizeText(value = '') {
  return String(value)
    .toLowerCase()
    .replace(/[“”]/g, '"')
    .replace(/[’]/g, "'")
    .replace(/[^\p{L}\p{N}\s:'"-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function titleCase(str) {
  return String(str || '').replace(/\w\S*/g, text => text.charAt(0).toUpperCase() + text.slice(1).toLowerCase());
}

function hasAny(text, words = []) {
  return words.some(word => text.includes(normalizeText(word)));
}

function detectLanguage(message = '') {
  const text = String(message || '');
  const lower = normalizeText(text);
  const hasDevanagari = /[\u0900-\u097F]/.test(text);
  const hinglishWords = [
    'kya', 'hai', 'haan', 'nahi', 'mat', 'mujhe', 'mujko', 'mere', 'mera', 'meri', 'de', 'do', 'bata', 'batao', 'suggest',
    'recommend', 'chahiye', 'karo', 'karna', 'anime', 'pyaar', 'pyar', 'dard', 'darr', 'raaz', 'wala', 'wali', 'jaisa', 'jaise',
    'kuch', 'aisa', 'accha', 'acha', 'best', 'bhai', 'yar', 'yaar', 'dekhu', 'dekhna', 'mood', 'namaste', 'namaskar', 'shukriya', 'dhanyawad'
  ];
  const englishWords = ['recommend', 'suggest', 'anime', 'watch', 'next', 'like', 'after', 'genre', 'mood', 'short', 'dark'];
  const hasHinglish = hasAny(lower, hinglishWords);
  const hasEnglish = hasAny(lower, englishWords);

  if (hasDevanagari) return 'hi';
  if (hasHinglish && hasEnglish) return 'hinglish';
  if (hasHinglish) return 'hinglish';
  return 'en';
}

function detectIntent(message = '') {
  const lower = normalizeText(message);
  if (!lower) return 'recommend';
  if (/^(hi|hello|hey|yo|namaste|namaskar|hii|hiii|hello bhai|hey bot)\b/.test(lower)) return 'greeting';
  if (hasAny(lower, ['what can you do', 'help', 'kaise use', 'kya kar sakte', 'kya kar sakta', 'features', 'commands'])) return 'help';
  if (hasAny(lower, ['why', 'reason', 'kyu', 'kyun', 'kyo', 'explain', 'samjhao'])) return 'explain';
  if (hasAny(lower, ['thanks', 'thank you', 'shukriya', 'dhanyawad', 'ty'])) return 'thanks';
  return 'recommend';
}

function detectReferenceAnime(message) {
  const lower = normalizeText(message);
  const exact = knownTitles.find(title => lower.includes(normalizeText(title)));
  if (exact) return exact;

  const likeMatch = lower.match(/(?:like|after|similar to|same as|jaisa|jaise|ke baad|jese|jaisa anime|jaisi anime)\s+([a-z0-9\s:-]{3,50})/i);
  if (likeMatch?.[1]) {
    const cleaned = likeMatch[1]
      .replace(/\b(but|par|lekin|under|with|aur|or|jisme|jismein|with)\b.*$/i, '')
      .trim();
    if (cleaned.length > 2) return titleCase(cleaned);
  }

  return null;
}

function detectBareTitleCandidate(message = '', context = {}) {
  const raw = String(message || '').trim();
  const lower = normalizeText(raw);
  if (!raw || raw.length < 2 || raw.length > 70) return null;
  if (context.intent && context.intent !== 'recommend') return null;
  if (context.matchedProfiles?.length || context.explicitGenres?.length) return null;
  if (detectEpisodeLimit(raw) || detectAvoids(raw).genres.length || detectAvoids(raw).tags.length) return null;
  const commandWords = [
    'recommend', 'suggest', 'watch', 'next', 'what', 'which', 'kya', 'kaunsa', 'kaunsi', 'bata', 'batao', 'chahiye',
    'karo', 'do', 'mujhe', 'mere', 'anime', 'mood', 'genre', 'something', 'kuch', 'show', 'series', 'under', 'less'
  ];
  if (hasAny(lower, commandWords)) return null;
  return titleCase(raw.replace(/[?!.]+$/g, '').trim());
}

function detectEpisodeLimit(message = '') {
  const lower = normalizeText(message);
  const numeric = lower.match(/(?:under|below|less than|kam se kam nahi|se kam|kam|within|upto|up to)\s*(\d{1,3})\s*(?:episodes|eps|episode|ep)?/i);
  if (numeric?.[1]) return Number(numeric[1]) + 1;
  const direct = lower.match(/(\d{1,3})\s*(?:episodes|eps|episode|ep)\s*(?:tak|ke andar|only|hi)?/i);
  if (direct?.[1]) return Number(direct[1]) + 1;
  if (hasAny(lower, ['short', 'small', 'quick', 'few episodes', 'binge', 'one night', 'weekend', 'chhota', 'chota', 'jaldi khatam', 'short anime'])) return 31;
  return null;
}

function detectExplicitGenres(message = '') {
  const lower = normalizeText(message);
  return uniq(genreAliases.filter(item => hasAny(lower, item.words)).map(item => item.genre));
}

function detectAvoids(message = '') {
  const lower = normalizeText(message);
  const avoids = avoidMap.filter(item => hasAny(lower, item.words));
  return {
    genres: uniq(avoids.flatMap(item => item.genres || [])),
    tags: uniq(avoids.flatMap(item => item.tags || [])),
    maxEpisodes: avoids.find(item => item.maxEpisodes)?.maxEpisodes || null
  };
}

function getUserTaste(user, language = 'en') {
  if (!user?.id) return { genres: [], note: '' };
  const events = getUserActivity(user.id, 120);
  const profile = buildGenreProfile(user, events);
  const genres = profile.slice(0, 4).map(item => item.genre);
  const top = genres.slice(0, 3).join(', ') || 'still learning';
  const favoriteTop = user.favoriteGenres?.slice(0, 3).join(', ');
  let note = '';
  if (events.length) {
    note = languageLine(language, {
      en: `I also used your AniMatch activity profile: ${top}.`,
      hi: `मैंने आपकी AniMatch activity profile भी use की: ${top}.`,
      hinglish: `Maine tumhari AniMatch activity profile bhi use ki: ${top}.`
    });
  } else if (favoriteTop) {
    note = languageLine(language, {
      en: `I also used your signup favorites: ${favoriteTop}.`,
      hi: `मैंने आपके signup favorites भी use किए: ${favoriteTop}.`,
      hinglish: `Maine tumhare signup favorites bhi use kiye: ${favoriteTop}.`
    });
  }
  return { genres, note };
}

function labelMoodKeys(keys, language) {
  return keys
    .map(key => moodProfiles.find(profile => profile.key === key)?.label?.[language] || moodProfiles.find(profile => profile.key === key)?.label?.hinglish || key)
    .filter(Boolean)
    .join(', ');
}

export function analyzeUserMessage(message = '', user = null) {
  const lower = normalizeText(message);
  const language = detectLanguage(message);
  const intent = detectIntent(message);
  const matchedProfiles = moodProfiles.filter(profile => hasAny(lower, profile.words));
  const explicitGenres = detectExplicitGenres(message);
  const avoids = detectAvoids(message);
  const userTaste = getUserTaste(user, language);

  const genres = uniq([
    ...matchedProfiles.flatMap(profile => profile.genres),
    ...explicitGenres,
    ...(intent === 'recommend' && !matchedProfiles.length && !explicitGenres.length ? userTaste.genres.slice(0, 3) : [])
  ]).filter(genre => !avoids.genres.includes(genre));

  const tags = uniq(matchedProfiles.flatMap(profile => profile.tags))
    .filter(tag => !avoids.tags.includes(tag))
    .slice(0, 6);

  const moodKeys = matchedProfiles.map(profile => profile.key);
  const maxEpisodes = detectEpisodeLimit(message) || avoids.maxEpisodes || null;
  const wantsMovie = hasAny(lower, ['movie', 'film', 'anime movie', 'movie chahiye']);
  const referenceTitle = detectReferenceAnime(message) || detectBareTitleCandidate(message, { intent, matchedProfiles, explicitGenres });

  return {
    language,
    intent,
    moodKeys,
    moodLabel: labelMoodKeys(moodKeys, language),
    genres,
    tags,
    avoidGenres: avoids.genres,
    avoidTags: avoids.tags,
    referenceTitle,
    maxEpisodes,
    wantsMovie,
    userTasteGenres: userTaste.genres,
    userTasteNote: userTaste.note
  };
}

function buildNaturalReply({ suggestions, analysis, reasonParts, referenceAnime, exactIncluded = false }) {
  const count = suggestions.length;
  const title = referenceAnime?.title?.english || referenceAnime?.title?.romaji;
  const moodText = analysis.moodLabel || analysis.genres.slice(0, 2).join(' + ');
  const exactLine = exactIncluded && title ? languageLine(analysis.language, {
    en: `First I’m showing ${title}, then more anime with a similar vibe.`,
    hi: `सबसे पहले ${title} दिखा रहा हूँ, फिर उसी vibe जैसे और anime.`,
    hinglish: `Sabse pehle ${title} dikha raha hoon, phir usi vibe jaise aur anime.`
  }) : '';
  const reason = [exactLine, ...reasonParts.filter(Boolean)].join(' ');

  if (analysis.intent === 'greeting') {
    if (analysis.language === 'hi') return 'नमस्ते! मैं AniBot हूँ। आप अपना mood, genre, favorite anime, episode limit या “Death Note jaisa kuch” लिखो — मैं आपके लिए anime recommend कर दूँगा।';
    if (analysis.language === 'hinglish') return 'Hey! Main AniBot hoon. Bas apna mood, genre, favorite anime ya episode limit bata do — main tumhe watch karne ke liye best anime recommend kar dunga.';
    return 'Hey! I’m AniBot. Tell me your mood, genre, favorite anime, or episode limit, and I’ll recommend what to watch next.';
  }

  if (analysis.intent === 'help') {
    if (analysis.language === 'hi') return 'मैं Hindi, English और Hinglish समझ सकता हूँ। आप लिख सकते हैं: “mujhe dark anime chahiye”, “romance but not cringe”, “Jujutsu Kaisen ke baad kya dekhu”, या “30 episodes se kam anime”.';
    if (analysis.language === 'hinglish') return 'Main Hindi, English aur Hinglish samajh sakta hoon. Try karo: “kuch dark recommend karo”, “romance but not cringe”, “Jujutsu Kaisen ke baad kya dekhu”, ya “30 episodes se kam anime”.';
    return 'I can understand Hindi, English, and Hinglish. Try: “dark fantasy under 30 episodes”, “romance but not cringe”, “what to watch after Jujutsu Kaisen?”, or “beginner-friendly anime”.';
  }

  if (analysis.intent === 'thanks') {
    if (analysis.language === 'hi') return 'आपका स्वागत है! अगली बार mood या anime reference के साथ पूछना, मैं और accurate recommendations दूँगा।';
    if (analysis.language === 'hinglish') return 'Welcome! Next time mood ya anime reference ke saath puchna, main aur accurate recommendations de dunga.';
    return 'You’re welcome! Ask with a mood or reference anime next time and I’ll make the recommendations sharper.';
  }

  if (count === 0) {
    if (analysis.language === 'hi') return 'मुझे exact match नहीं मिला। थोड़ा और detail दें — genre, mood, episode limit, या कोई reference anime बताइए।';
    if (analysis.language === 'hinglish') return 'Mujhe exact match nahi mila. Thoda aur detail do — genre, mood, episode limit, ya koi reference anime batao.';
    return 'I could not find a strong match. Add a genre, mood, episode limit, or reference anime and I’ll try again.';
  }

  if (analysis.language === 'hi') {
    return `आपके लिए ${count} anime चुने हैं${title ? `, ${title} को reference मानकर` : ''}. ${moodText ? `Mood/style: ${moodText}.` : ''} ${reason}`.replace(/\s+/g, ' ').trim();
  }
  if (analysis.language === 'hinglish') {
    return `Maine tumhare liye ${count} anime shortlist kiye hain${title ? `, ${title} ko reference maan kar` : ''}. ${moodText ? `Mood/style: ${moodText}.` : ''} ${reason}`.replace(/\s+/g, ' ').trim();
  }
  return `I shortlisted ${count} anime for you${title ? ` using ${title} as a reference` : ''}. ${moodText ? `Mood/style: ${moodText}.` : ''} ${reason}`.replace(/\s+/g, ' ').trim();
}

function getIntentOnlyResponse(message, user) {
  const analysis = analyzeUserMessage(message, user);
  if (['greeting', 'help', 'thanks'].includes(analysis.intent)) {
    return {
      reply: buildNaturalReply({ suggestions: [], analysis, reasonParts: [], referenceAnime: null }),
      analysis,
      suggestions: [],
      quickReplies: buildQuickReplies(analysis)
    };
  }
  return null;
}

function buildQuickReplies(analysis) {
  if (analysis.language === 'hi') {
    return ['मुझे dark anime चाहिए', '30 episodes से कम', 'romance but not cringe', 'Death Note जैसा कुछ'];
  }
  if (analysis.language === 'hinglish') {
    return ['Kuch dark recommend karo', '30 episodes se kam', 'Romance but not cringe', 'Death Note jaisa kuch'];
  }
  return ['Dark anime under 30 episodes', 'Something emotional and short', 'Romance but not cringe', 'Anime like Death Note'];
}

export async function getChatRecommendations(message, user = null) {
  const intentOnly = getIntentOnlyResponse(message, user);
  if (intentOnly) return intentOnly;

  const analysis = analyzeUserMessage(message, user);
  let reasonParts = [];
  let genreIn = analysis.genres;
  let tagIn = analysis.tags;
  let referenceAnime = null;

  if (analysis.referenceTitle) {
    try {
      referenceAnime = await findAnimeByTitle(analysis.referenceTitle);
    } catch {
      referenceAnime = fallbackCatalog.find(item => normalizeText(item.title) === normalizeText(analysis.referenceTitle));
      if (referenceAnime) {
        referenceAnime = { ...referenceAnime, title: { english: referenceAnime.title, romaji: referenceAnime.title } };
      }
    }
    if (referenceAnime) {
      genreIn = uniq([...genreIn, ...(referenceAnime.genres || []).slice(0, 4)]).filter(genre => !analysis.avoidGenres.includes(genre));
      const strongTags = (referenceAnime.tags || [])
        .filter(tag => tag.rank >= 70 && !tag.isMediaSpoiler)
        .map(tag => tag.name)
        .filter(tag => !analysis.avoidTags.includes(tag))
        .slice(0, 5);
      tagIn = uniq([...tagIn, ...strongTags]).slice(0, 6);
      reasonParts.push(languageLine(analysis.language, {
        en: `I used ${referenceAnime.title.english || referenceAnime.title.romaji} as your taste reference.`,
        hi: `${referenceAnime.title.english || referenceAnime.title.romaji} को taste reference की तरह use किया।`,
        hinglish: `${referenceAnime.title.english || referenceAnime.title.romaji} ko taste reference ki tarah use kiya.`
      }));
    }
  }

  if (analysis.maxEpisodes) {
    reasonParts.push(languageLine(analysis.language, {
      en: `I kept the list around ${analysis.maxEpisodes - 1} episodes or less where possible.`,
      hi: `जहाँ possible है, list को लगभग ${analysis.maxEpisodes - 1} episodes या उससे कम रखा।`,
      hinglish: `Jahan possible hai, list ko around ${analysis.maxEpisodes - 1} episodes ya usse kam rakha.`
    }));
  }

  if (analysis.avoidGenres.length || analysis.avoidTags.length) {
    reasonParts.push(languageLine(analysis.language, {
      en: `I avoided: ${[...analysis.avoidGenres, ...analysis.avoidTags].join(', ')}.`,
      hi: `मैंने avoid किया: ${[...analysis.avoidGenres, ...analysis.avoidTags].join(', ')}.`,
      hinglish: `Maine avoid kiya: ${[...analysis.avoidGenres, ...analysis.avoidTags].join(', ')}.`
    }));
  }

  if (analysis.userTasteNote && !analysis.referenceTitle && genreIn.length) reasonParts.push(analysis.userTasteNote);
  if (!reasonParts.length && !analysis.moodKeys.length && !genreIn.length) {
    reasonParts.push(languageLine(analysis.language, {
      en: 'I used popular, highly rated anime as a safe starting point.',
      hi: 'Safe starting point के लिए popular और highly rated anime use किए।',
      hinglish: 'Safe starting point ke liye popular aur highly rated anime use kiye.'
    }));
  }

  let recommendations = [];
  try {
    recommendations = await searchAnime({
      search: null,
      genreIn: genreIn.length ? genreIn : null,
      tagIn: tagIn.length ? tagIn : null,
      maxEpisodes: analysis.maxEpisodes,
      sort: ['SCORE_DESC', 'POPULARITY_DESC'],
      perPage: 18
    });
  } catch {
    recommendations = fallbackRecommendations({ genreIn, maxEpisodes: analysis.maxEpisodes, referenceAnime });
    reasonParts.push(languageLine(analysis.language, {
      en: 'AniList is unreachable right now, so I used AniBot offline fallback recommendations.',
      hi: 'अभी AniList reachable नहीं है, इसलिए मैंने AniBot offline fallback recommendations use किए।',
      hinglish: 'Abhi AniList reachable nahi hai, isliye maine AniBot offline fallback recommendations use kiye.'
    }));
  }

  const filtered = recommendations
    .filter(anime => !referenceAnime || String(anime.id) !== String(referenceAnime.id))
    .filter(anime => !analysis.avoidGenres.some(genre => anime.genres?.includes(genre)))
    .slice(0, referenceAnime ? 7 : 8);

  const toSuggestion = (anime, extra = {}) => ({
    id: anime.id,
    title: anime.title?.english || anime.title?.romaji || anime.title?.native || anime.title || 'Untitled Anime',
    coverImage: anime.coverImage || { extraLarge: placeholderCover(anime.title?.english || anime.title?.romaji || anime.title || 'AniMatch') },
    bannerImage: anime.bannerImage,
    score: anime.averageScore || anime.meanScore || anime.score,
    averageScore: anime.averageScore || anime.meanScore || anime.score,
    meanScore: anime.meanScore,
    episodes: anime.episodes,
    genres: anime.genres || [],
    description: anime.description,
    reason: extra.reason || buildAnimeReason(anime, analysis, referenceAnime),
    ...extra
  });

  const suggestions = [
    ...(referenceAnime ? [toSuggestion(referenceAnime, {
      matchLabel: languageLine(analysis.language, { en: 'Exact match', hi: 'Exact match', hinglish: 'Exact match' }),
      reason: languageLine(analysis.language, {
        en: `This is the anime you searched for. I’m placing it first, then showing similar picks.`,
        hi: `यह वही anime है जिसे आपने search किया। इसे पहले रखा है, फिर similar picks दिखाए हैं।`,
        hinglish: `Ye wahi anime hai jo tumne search kiya. Isko first rakha hai, phir similar picks dikhaye hain.`
      })
    })] : []),
    ...filtered.map(anime => toSuggestion(anime))
  ].slice(0, 8);

  return {
    reply: buildNaturalReply({ suggestions, analysis, reasonParts, referenceAnime, exactIncluded: Boolean(referenceAnime) }),
    analysis: { ...analysis, exactMatchFirst: Boolean(referenceAnime) },
    suggestions,
    quickReplies: buildQuickReplies(analysis)
  };
}

function languageLine(language, lines) {
  return lines[language] || lines.hinglish || lines.en;
}

function buildAnimeReason(anime, analysis, referenceAnime) {
  const title = anime.title?.english || anime.title?.romaji || anime.title || 'This anime';
  const overlappingGenres = referenceAnime
    ? (anime.genres || []).filter(genre => referenceAnime.genres?.includes(genre))
    : (anime.genres || []).filter(genre => analysis.genres.includes(genre));

  if (analysis.language === 'hi') {
    if (referenceAnime && overlappingGenres.length) return `${title} में ${overlappingGenres.slice(0, 2).join(' + ')} vibe मिलती है, इसलिए यह आपके reference anime से match करता है।`;
    if (analysis.maxEpisodes && anime.episodes && anime.episodes < analysis.maxEpisodes) return `${title} short watch है: ${anime.episodes} episodes और ratings भी strong हैं।`;
    if ((anime.genres || []).length) return `${title} ${anime.genres.slice(0, 2).join(' + ')} style में fit बैठता है।`;
    return `${title} popular है और explore करने के लिए safe recommendation है।`;
  }

  if (analysis.language === 'hinglish') {
    if (referenceAnime && overlappingGenres.length) return `${title} me ${overlappingGenres.slice(0, 2).join(' + ')} wali vibe milti hai, isliye ye tumhare reference anime se match karta hai.`;
    if (analysis.maxEpisodes && anime.episodes && anime.episodes < analysis.maxEpisodes) return `${title} short watch hai: ${anime.episodes} episodes, aur ratings bhi strong hain.`;
    if ((anime.genres || []).length) return `${title} ${anime.genres.slice(0, 2).join(' + ')} style me fit baithta hai.`;
    return `${title} popular hai aur explore karne ke liye safe recommendation hai.`;
  }

  if (referenceAnime && overlappingGenres.length) return `${title} matches ${overlappingGenres.slice(0, 2).join(' + ')} elements from your reference anime.`;
  if (analysis.maxEpisodes && anime.episodes && anime.episodes < analysis.maxEpisodes) return `${title} is a good short watch with ${anime.episodes} episodes and strong ratings.`;
  if ((anime.genres || []).length) return `${title} fits the ${anime.genres.slice(0, 2).join(' + ')} style you asked for.`;
  return `${title} is popular with anime fans and is a safe recommendation to explore.`;
}
