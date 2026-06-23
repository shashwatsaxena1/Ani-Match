import { filterCustomAnime, getCustomMediaById, searchCustomMedia } from './customMediaService.js';

const ANILIST_ENDPOINT = 'https://graphql.anilist.co';

async function anilistRequest(query, variables = {}) {
  const response = await fetch(ANILIST_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json'
    },
    body: JSON.stringify({ query, variables })
  });

  const payload = await response.json();

  if (!response.ok || payload.errors) {
    const message = payload?.errors?.[0]?.message || `AniList request failed with status ${response.status}`;
    const error = new Error(message);
    error.status = response.status || 502;
    throw error;
  }

  return payload.data;
}

export const mediaCardFields = `
  id
  idMal
  type
  title { romaji english native }
  coverImage { extraLarge large medium color }
  bannerImage
  description(asHtml: false)
  episodes
  chapters
  volumes
  duration
  status
  format
  season
  seasonYear
  averageScore
  meanScore
  popularity
  favourites
  genres
  studios(isMain: true) { nodes { id name } }
  tags { id name rank isMediaSpoiler }
  externalLinks { id url site type language color icon notes isDisabled }
`;

const pageQuery = `
  query ($page: Int, $perPage: Int, $sort: [MediaSort], $season: MediaSeason, $seasonYear: Int, $type: MediaType) {
    Page(page: $page, perPage: $perPage) {
      media(type: $type, sort: $sort, season: $season, seasonYear: $seasonYear, isAdult: false) {
        ${mediaCardFields}
      }
    }
  }
`;

const searchQuery = `
  query ($page: Int, $perPage: Int, $search: String, $genreIn: [String], $tagIn: [String], $sort: [MediaSort]) {
    Page(page: $page, perPage: $perPage) {
      media(
        type: ANIME,
        search: $search,
        genre_in: $genreIn,
        tag_in: $tagIn,
        sort: $sort,
        isAdult: false
      ) {
        ${mediaCardFields}
      }
    }
  }
`;

const searchWithEpisodeLimitQuery = `
  query ($page: Int, $perPage: Int, $search: String, $genreIn: [String], $tagIn: [String], $sort: [MediaSort], $maxEpisodes: Int) {
    Page(page: $page, perPage: $perPage) {
      media(
        type: ANIME,
        search: $search,
        genre_in: $genreIn,
        tag_in: $tagIn,
        episodes_lesser: $maxEpisodes,
        sort: $sort,
        isAdult: false
      ) {
        ${mediaCardFields}
      }
    }
  }
`;

const mangaSearchQuery = `
  query ($page: Int, $perPage: Int, $search: String, $genreIn: [String], $tagIn: [String], $sort: [MediaSort]) {
    Page(page: $page, perPage: $perPage) {
      media(
        type: MANGA,
        search: $search,
        genre_in: $genreIn,
        tag_in: $tagIn,
        sort: $sort,
        isAdult: false
      ) {
        ${mediaCardFields}
      }
    }
  }
`;

const detailQuery = `
  query ($id: Int) {
    Media(id: $id) {
      ${mediaCardFields}
      source
      countryOfOrigin
      trailer { id site thumbnail }
      rankings { id rank type allTime season year context }
      characters(sort: [ROLE, RELEVANCE], perPage: 12) {
        edges {
          role
          node { id name { full native } image { large medium } }
          voiceActors(language: JAPANESE, sort: [RELEVANCE]) { id name { full native } image { large medium } languageV2 }
        }
      }
      relations {
        edges {
          relationType(version: 2)
          node {
            id
            type
            format
            title { romaji english native }
            coverImage { extraLarge large medium color }
            averageScore
            episodes
            chapters
            volumes
            genres
          }
        }
      }
      recommendations(sort: [RATING_DESC], perPage: 10) {
        nodes {
          rating
          mediaRecommendation {
            id
            title { romaji english native }
            coverImage { extraLarge large medium color }
            averageScore
            episodes
            chapters
            volumes
            genres
          }
        }
      }
    }
  }
`;

const titleLookupQuery = `
  query ($search: String) {
    Page(page: 1, perPage: 1) {
      media(type: ANIME, search: $search, sort: [SEARCH_MATCH, POPULARITY_DESC], isAdult: false) {
        ${mediaCardFields}
      }
    }
  }
`;

export function getCurrentAnimeSeason(date = new Date()) {
  const month = date.getMonth() + 1;
  const seasonYear = date.getFullYear();
  if (month >= 1 && month <= 3) return { season: 'WINTER', seasonYear };
  if (month >= 4 && month <= 6) return { season: 'SPRING', seasonYear };
  if (month >= 7 && month <= 9) return { season: 'SUMMER', seasonYear };
  return { season: 'FALL', seasonYear };
}

export async function getTrendingAnime(perPage = 14) {
  const data = await anilistRequest(pageQuery, { page: 1, perPage, type: 'ANIME', sort: ['TRENDING_DESC', 'POPULARITY_DESC'] });
  const custom = filterCustomAnime({ limit: 4 });
  return [...custom, ...data.Page.media].slice(0, perPage);
}

export async function getPopularAnime(perPage = 14) {
  const data = await anilistRequest(pageQuery, { page: 1, perPage, type: 'ANIME', sort: ['POPULARITY_DESC', 'SCORE_DESC'] });
  const custom = filterCustomAnime({ limit: 4 });
  return [...custom, ...data.Page.media].slice(0, perPage);
}

export async function getSeasonalAnime(perPage = 14) {
  const { season, seasonYear } = getCurrentAnimeSeason();
  const data = await anilistRequest(pageQuery, {
    page: 1,
    perPage,
    type: 'ANIME',
    sort: ['POPULARITY_DESC', 'TRENDING_DESC'],
    season,
    seasonYear
  });
  const custom = filterCustomAnime({ season, seasonYear, limit: 4 });
  return { season, seasonYear, anime: [...custom, ...data.Page.media].slice(0, perPage) };
}

export async function searchAnime({ search, genreIn, tagIn, maxEpisodes, sort = ['SEARCH_MATCH', 'POPULARITY_DESC'], perPage = 18 }) {
  const hasEpisodeLimit = Number(maxEpisodes) > 0;
  const variables = {
    page: 1,
    perPage,
    search: search || null,
    genreIn: genreIn?.length ? genreIn : null,
    tagIn: tagIn?.length ? tagIn : null,
    sort
  };

  if (hasEpisodeLimit) {
    variables.maxEpisodes = Number(maxEpisodes);
  }

  const data = await anilistRequest(hasEpisodeLimit ? searchWithEpisodeLimitQuery : searchQuery, variables);
  const custom = filterCustomAnime({ search, genreIn, maxEpisodes: hasEpisodeLimit ? Number(maxEpisodes) : null, limit: 8 });
  return [...custom, ...data.Page.media].slice(0, perPage);
}

export async function getTopManga(perPage = 14) {
  const data = await anilistRequest(pageQuery, { page: 1, perPage, type: 'MANGA', sort: ['POPULARITY_DESC', 'SCORE_DESC'] });
  const custom = searchCustomMedia({ type: 'MANGA', contentKind: null, limit: 4 });
  return [...custom, ...data.Page.media].slice(0, perPage);
}

export async function getRecommendedAnime(perPage = 14) {
  const data = await anilistRequest(pageQuery, { page: 1, perPage, type: 'ANIME', sort: ['SCORE_DESC', 'POPULARITY_DESC'] });
  const custom = filterCustomAnime({ limit: 4 });
  return [...custom, ...data.Page.media].slice(0, perPage);
}

export async function getRecommendedManga(perPage = 14) {
  const data = await anilistRequest(pageQuery, { page: 1, perPage, type: 'MANGA', sort: ['SCORE_DESC', 'POPULARITY_DESC'] });
  const custom = searchCustomMedia({ type: 'MANGA', contentKind: null, limit: 4 });
  return [...custom, ...data.Page.media].slice(0, perPage);
}

export async function searchManga({ search, genreIn, tagIn, sort = ['SEARCH_MATCH', 'POPULARITY_DESC'], perPage = 18 }) {
  const variables = {
    page: 1,
    perPage,
    search: search || null,
    genreIn: genreIn?.length ? genreIn : null,
    tagIn: tagIn?.length ? tagIn : null,
    sort
  };
  const data = await anilistRequest(mangaSearchQuery, variables);
  const custom = searchCustomMedia({ search, type: 'MANGA', genreIn, limit: 8 });
  return [...custom, ...data.Page.media].slice(0, perPage);
}

export async function getAnimeDetail(id) {
  if (String(id).startsWith('custom-')) return getCustomMediaById(id);
  const data = await anilistRequest(detailQuery, { id: Number(id) });
  return data.Media;
}

export async function findAnimeByTitle(title) {
  if (!title) return null;
  const data = await anilistRequest(titleLookupQuery, { search: title });
  return data.Page.media?.[0] || null;
}
