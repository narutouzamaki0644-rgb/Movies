import type { EpisodeItem, GenreCategory, MediaType, TitleItem } from '../types/cineflix';

export interface CatalogFilterOptions {
  query?: string;
  type?: MediaType | 'all';
  genre?: GenreCategory | string;
}

/**
 * Filters catalog titles by live search query, media type, and genre.
 */
export function filterCatalog(titles: TitleItem[], options: CatalogFilterOptions): TitleItem[] {
  const normalizedQuery = (options.query ?? '').trim().toLowerCase();
  const typeFilter = options.type ?? 'all';
  const genreFilter = options.genre ?? 'All';

  return titles.filter((item) => {
    if (typeFilter !== 'all' && item.type !== typeFilter) {
      return false;
    }
    if (genreFilter && genreFilter !== 'All') {
      const hasGenre = item.genres.some((g) => g.toLowerCase() === genreFilter.toLowerCase());
      if (!hasGenre) return false;
    }
    if (normalizedQuery.length > 0) {
      const haystack = `${item.title} ${item.tagline ?? ''} ${item.description} ${item.genres.join(' ')} ${item.releaseYear}`.toLowerCase();
      if (!haystack.includes(normalizedQuery)) return false;
    }
    return true;
  });
}

/**
 * Finds related titles ordered by shared genre count and matching rating relevance.
 */
export function getRelatedTitles(
  titles: TitleItem[],
  current: TitleItem,
  limitCount = 6,
): TitleItem[] {
  const currentGenres = new Set(current.genres.map((g) => g.toLowerCase()));
  return titles
    .filter((t) => t.id !== current.id)
    .map((candidate) => {
      let score = 0;
      for (const g of candidate.genres) {
        if (currentGenres.has(g.toLowerCase())) score += 2;
      }
      if (candidate.type === current.type) score += 1;
      if (candidate.recommended) score += 0.5;
      return { candidate, score };
    })
    .sort((a, b) => b.score - a.score || b.candidate.releaseYear - a.candidate.releaseYear)
    .slice(0, limitCount)
    .map((entry) => entry.candidate);
}

/**
 * Sorts episodes cleanly by seasonNumber then episodeNumber.
 */
export function sortEpisodes(episodes: EpisodeItem[]): EpisodeItem[] {
  return [...episodes].sort((a, b) => {
    if (a.seasonNumber !== b.seasonNumber) {
      return a.seasonNumber - b.seasonNumber;
    }
    return a.episodeNumber - b.episodeNumber;
  });
}

/**
 * Returns the next episode in sequence across seasons, or null if on the series finale.
 */
export function getNextEpisode(
  episodes: EpisodeItem[],
  currentEpisodeId: string,
): EpisodeItem | null {
  const ordered = sortEpisodes(episodes);
  const idx = ordered.findIndex((ep) => ep.id === currentEpisodeId);
  if (idx === -1 || idx + 1 >= ordered.length) {
    return null;
  }
  return ordered[idx + 1];
}

/**
 * Groups episodes into sorted season numbers.
 */
export function getSeasonNumbers(episodes: EpisodeItem[]): number[] {
  const set = new Set<number>();
  for (const ep of episodes) {
    set.add(ep.seasonNumber);
  }
  return Array.from(set).sort((a, b) => a - b);
}

/**
 * Clamps resume playback timestamp so completed videos restart cleanly near 0
 * while in-progress playback resumes reliably.
 */
export function getResumeTimestamp(progressSeconds: number, durationSeconds: number): number {
  if (!Number.isFinite(progressSeconds) || progressSeconds <= 2) return 0;
  if (Number.isFinite(durationSeconds) && durationSeconds > 10 && progressSeconds >= durationSeconds * 0.96) {
    return 0;
  }
  return Math.floor(progressSeconds);
}

/**
 * Validates that a user-provided media or image URL uses a safe scheme (http, https, relative asset, or safe image data URL).
 */
export function isSafeMediaUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  if (trimmed.startsWith('data:image/')) {
    return /^data:image\/(png|jpeg|jpg|webp|svg\+xml);/i.test(trimmed);
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Sanitizes an identifier to match Firestore ID requirements (`^[a-zA-Z0-9_-]+$`).
 */
export function slugifyId(input: string, fallbackPrefix = 'item'): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return cleaned || `${fallbackPrefix}-${Date.now()}`;
}

/**
 * Formats seconds into MM:SS or H:MM:SS for the video player HUD.
 */
export function formatPlayerTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

/**
 * Determines whether the current browser pathname targets the standalone Admin Console (/admin).
 */
export function isAdminPathname(pathname: string): boolean {
  const normalized = pathname.trim().toLowerCase().replace(/\/+$/, '') || '/';
  return normalized === '/admin' || normalized.startsWith('/admin/');
}

