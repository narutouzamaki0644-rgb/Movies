import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterCatalog,
  formatPlayerTime,
  getNextEpisode,
  getRelatedTitles,
  getResumeTimestamp,
  getSeasonNumbers,
  isAdminPathname,
  isSafeMediaUrl,
  slugifyId,
} from './catalogLogic';
import type { EpisodeItem, TitleItem } from '../types/cineflix';

const sampleTitles: TitleItem[] = [
  {
    id: 'obsidian-horizon',
    title: 'Obsidian Horizon',
    type: 'movie',
    tagline: 'Beyond the ring lies silence.',
    description: 'An orbital surveyor uncovers a signal from an uncharted exoplanet.',
    releaseYear: 2026,
    rating: '8.9',
    maturityRating: 'PG-13',
    duration: '2h 18m',
    genres: ['Sci-Fi', 'Thriller'],
    posterUrl: '/src/assets/images/poster_solar_drift_1797240563144.jpg',
    backdropUrl: '/src/assets/images/hero_obsidian_horizon_1797240563012.jpg',
    featured: true,
    trending: true,
    recentlyAdded: false,
    recommended: true,
    viewCount: 1200,
  },
  {
    id: 'ashes-of-kowloon',
    title: 'Ashes of Kowloon',
    type: 'series',
    description: 'A detective traces black-market neural chips across rain-drenched rooftops.',
    releaseYear: 2025,
    rating: '9.1',
    maturityRating: 'TV-MA',
    duration: '2 Seasons',
    genres: ['Thriller', 'Action'],
    posterUrl: '/src/assets/images/hero_ashes_kowloon_1797240563445.jpg',
    backdropUrl: '/src/assets/images/hero_ashes_kowloon_1797240563445.jpg',
    featured: true,
    trending: true,
    recentlyAdded: true,
    recommended: true,
    viewCount: 980,
  },
  {
    id: 'midnight-laughter',
    title: 'Midnight Comedy Club',
    type: 'movie',
    description: 'Four touring stand-up comics get snowed into a mountain lodge.',
    releaseYear: 2024,
    rating: '7.8',
    maturityRating: 'R',
    duration: '1h 42m',
    genres: ['Comedy', 'Drama'],
    posterUrl: '/src/assets/images/poster_echoes_glass_1797240561821.jpg',
    backdropUrl: '/src/assets/images/poster_echoes_glass_1797240561821.jpg',
    featured: false,
    trending: false,
    recentlyAdded: true,
    recommended: false,
    viewCount: 420,
  },
];

const sampleEpisodes: EpisodeItem[] = [
  {
    id: 'ep-s1-e2',
    seriesId: 'ashes-of-kowloon',
    seasonNumber: 1,
    episodeNumber: 2,
    title: 'Wet Neon',
    description: 'Second episode.',
    durationMinutes: 46,
    thumbnailUrl: '/a.jpg',
    videoUrl: 'https://example.com/2.mp4',
  },
  {
    id: 'ep-s1-e1',
    seriesId: 'ashes-of-kowloon',
    seasonNumber: 1,
    episodeNumber: 1,
    title: 'Static Signal',
    description: 'Pilot episode.',
    durationMinutes: 52,
    thumbnailUrl: '/a.jpg',
    videoUrl: 'https://example.com/1.mp4',
  },
  {
    id: 'ep-s2-e1',
    seriesId: 'ashes-of-kowloon',
    seasonNumber: 2,
    episodeNumber: 1,
    title: 'Harbor Fog',
    description: 'Season 2 premiere.',
    durationMinutes: 50,
    thumbnailUrl: '/a.jpg',
    videoUrl: 'https://example.com/3.mp4',
  },
];

test('filterCatalog filters by query, type, and genre', () => {
  assert.equal(filterCatalog(sampleTitles, { query: 'obsidian' }).length, 1);
  assert.equal(filterCatalog(sampleTitles, { type: 'series' }).length, 1);
  assert.equal(filterCatalog(sampleTitles, { genre: 'Thriller' }).length, 2);
  assert.equal(filterCatalog(sampleTitles, { genre: 'Comedy', type: 'series' }).length, 0);
});

test('getRelatedTitles excludes self and ranks overlapping genres higher', () => {
  const related = getRelatedTitles(sampleTitles, sampleTitles[0], 2);
  assert.equal(related.length, 2);
  assert.equal(related[0].id, 'ashes-of-kowloon');
});

test('getNextEpisode advances across seasons and stops at finale', () => {
  assert.equal(getSeasonNumbers(sampleEpisodes).join(','), '1,2');
  assert.equal(getNextEpisode(sampleEpisodes, 'ep-s1-e1')?.id, 'ep-s1-e2');
  assert.equal(getNextEpisode(sampleEpisodes, 'ep-s1-e2')?.id, 'ep-s2-e1');
  assert.equal(getNextEpisode(sampleEpisodes, 'ep-s2-e1'), null);
});

test('getResumeTimestamp resets finished videos and preserves active progress', () => {
  assert.equal(getResumeTimestamp(1.5, 120), 0);
  assert.equal(getResumeTimestamp(45.8, 120), 45);
  assert.equal(getResumeTimestamp(117, 120), 0);
});

test('isSafeMediaUrl blocks javascript: and accepts https and local assets', () => {
  assert.equal(isSafeMediaUrl('https://commondatastorage.googleapis.com/video.mp4'), true);
  assert.equal(isSafeMediaUrl('/src/assets/images/poster.jpg'), true);
  assert.equal(isSafeMediaUrl('javascript:alert(1)'), false);
  assert.equal(isSafeMediaUrl('data:text/html,<script>'), false);
});

test('slugifyId and formatPlayerTime produce valid strings', () => {
  assert.equal(slugifyId('Obsidian Horizon: 2026!'), 'obsidian-horizon-2026');
  assert.equal(formatPlayerTime(65), '1:05');
  assert.equal(formatPlayerTime(3665), '1:01:05');
});

test('isAdminPathname detects /admin routes and excludes consumer storefront routes', () => {
  assert.equal(isAdminPathname('/admin'), true);
  assert.equal(isAdminPathname('/admin/'), true);
  assert.equal(isAdminPathname('/Admin/catalog'), true);
  assert.equal(isAdminPathname('/'), false);
  assert.equal(isAdminPathname('/movies'), false);
  assert.equal(isAdminPathname('/administrator'), false);
});
