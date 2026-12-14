export type MediaType = 'movie' | 'series';

export type GenreCategory =
  | 'All'
  | 'Action'
  | 'Comedy'
  | 'Horror'
  | 'Romance'
  | 'Thriller'
  | 'Sci-Fi'
  | 'Drama';

export const GENRE_CATEGORIES: GenreCategory[] = [
  'All',
  'Action',
  'Sci-Fi',
  'Thriller',
  'Drama',
  'Horror',
  'Comedy',
  'Romance',
];

export interface TitleItem {
  id: string;
  title: string;
  type: MediaType;
  tagline?: string;
  description: string;
  releaseYear: number;
  rating: string;
  maturityRating: string;
  duration: string;
  genres: string[];
  posterUrl: string;
  backdropUrl: string;
  videoUrl?: string;
  subtitleUrl?: string;
  qualities?: string[];
  featured: boolean;
  trending: boolean;
  recentlyAdded: boolean;
  recommended: boolean;
  viewCount: number;
  createdAt?: string;
  updatedAt?: string;
  artworkTheme?: {
    accent: string;
    secondary: string;
    motif: 'orbit' | 'grid' | 'horizon' | 'monolith' | 'noir' | 'wave';
  };
}

export interface EpisodeItem {
  id: string;
  seriesId: string;
  seasonNumber: number;
  episodeNumber: number;
  title: string;
  description: string;
  durationMinutes: number;
  thumbnailUrl: string;
  videoUrl: string;
  subtitleUrl?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  role: 'user' | 'admin';
  status: 'active' | 'suspended';
  createdAt?: string;
  updatedAt?: string;
}

export interface WatchHistoryItem {
  id: string;
  userId: string;
  titleId: string;
  episodeId?: string;
  seasonNumber?: number;
  episodeNumber?: number;
  titleName: string;
  episodeTitle?: string;
  posterUrl: string;
  mediaType: MediaType;
  progressSeconds: number;
  durationSeconds: number;
  completed: boolean;
  updatedAt: string;
}

export type ActiveView =
  | 'home'
  | 'movies'
  | 'series'
  | 'trending'
  | 'categories'
  | 'mylist'
  | 'profile';

export interface SvgLayerInfo {
  id: string;
  label: string;
  visible: boolean;
  fill?: string;
  stroke?: string;
  textItems: { index: number; content: string }[];
}
