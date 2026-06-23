const MAX_MESSAGES_PER_ROOM = 80;

const seedRooms = [
  { id: 'anime-101922', animeId: 101922, title: 'Demon Slayer', coverImage: { medium: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/bx101922-1UQ9Ygb9L8iB.jpg' } },
  { id: 'anime-16498', animeId: 16498, title: 'Attack on Titan', coverImage: { medium: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/bx16498-C6FPmWm59CyP.jpg' } },
  { id: 'anime-1535', animeId: 1535, title: 'Death Note', coverImage: { medium: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/bx1535-4r88a1tsBEIz.jpg' } },
  { id: 'anime-21', animeId: 21, title: 'One Piece', coverImage: { medium: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/bx21-YCDoj1EkAxFn.jpg' } },
  { id: 'anime-20', animeId: 20, title: 'Naruto', coverImage: { medium: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/bx20-YJvLbgJQPCoI.jpg' } },
  { id: 'anime-11061', animeId: 11061, title: 'Hunter x Hunter', coverImage: { medium: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/bx11061-sIpBprNRfzCe.png' } }
];

const rooms = new Map();
const messages = new Map();

seedRooms.forEach(room => {
  rooms.set(room.id, {
    ...room,
    memberHint: Math.floor(Math.random() * 50) + 14,
    createdAt: new Date().toISOString()
  });
  messages.set(room.id, [
    makeSystemMessage(`Welcome to the ${room.title} community room. Pick this as your favorite anime and start chatting.`)
  ]);
});

function makeSystemMessage(text) {
  return {
    id: `system-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    user: 'AniMatch',
    text,
    role: 'system',
    createdAt: new Date().toISOString()
  };
}

function clean(value, fallback = '') {
  if (typeof value !== 'string') return fallback;
  return value.replace(/\s+/g, ' ').trim().slice(0, 500);
}

function titleOf(anime) {
  if (!anime?.title) return clean(anime?.name, 'Anime Room');
  if (typeof anime.title === 'string') return clean(anime.title, 'Anime Room');
  return clean(anime.title.english || anime.title.romaji || anime.title.native, 'Anime Room');
}

function roomIdForAnime(anime) {
  if (anime?.id || anime?.animeId) return `anime-${anime.id || anime.animeId}`;
  return `anime-${titleOf(anime).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || Date.now()}`;
}

export function listRooms() {
  return Array.from(rooms.values())
    .map(room => ({
      ...room,
      messageCount: messages.get(room.id)?.length || 0
    }))
    .sort((a, b) => b.messageCount - a.messageCount || b.memberHint - a.memberHint);
}

export function getOrCreateRoom(anime) {
  const id = roomIdForAnime(anime);
  if (!rooms.has(id)) {
    const title = titleOf(anime);
    const room = {
      id,
      animeId: anime?.id || anime?.animeId || null,
      title,
      coverImage: anime?.coverImage || null,
      bannerImage: anime?.bannerImage || null,
      genres: Array.isArray(anime?.genres) ? anime.genres.slice(0, 5) : [],
      memberHint: 1,
      createdAt: new Date().toISOString()
    };
    rooms.set(id, room);
    messages.set(id, [makeSystemMessage(`${title} room created. Fans can now chat here together.`)]);
  }
  return rooms.get(id);
}

export function getRoom(roomId) {
  return rooms.get(roomId) || null;
}

export function listMessages(roomId) {
  if (!messages.has(roomId)) return null;
  return messages.get(roomId);
}

export function addMessage(roomId, { user, text }) {
  if (!rooms.has(roomId)) return null;
  const safeUser = clean(user, 'Anime Fan').slice(0, 32) || 'Anime Fan';
  const safeText = clean(text).slice(0, 700);
  if (!safeText) {
    const error = new Error('Message cannot be empty');
    error.status = 400;
    throw error;
  }

  const message = {
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    user: safeUser,
    text: safeText,
    role: 'user',
    createdAt: new Date().toISOString()
  };

  const roomMessages = messages.get(roomId) || [];
  roomMessages.push(message);
  messages.set(roomId, roomMessages.slice(-MAX_MESSAGES_PER_ROOM));
  return message;
}
