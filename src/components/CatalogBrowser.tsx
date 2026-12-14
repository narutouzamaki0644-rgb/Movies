import { Check, Play, Plus } from 'lucide-react';
import type { GenreCategory, TitleItem } from '../types/cineflix';
import { GENRE_CATEGORIES } from '../types/cineflix';
import { TitleArtwork } from './TitleArtwork';

interface CatalogBrowserProps {
  heading: string;
  subtitle: string;
  titles: TitleItem[];
  selectedGenre: GenreCategory;
  onSelectGenre: (genre: GenreCategory) => void;
  showGenreFilter: boolean;
  watchlistIds: string[];
  onWatchNow: (title: TitleItem) => void;
  onOpenDetails: (title: TitleItem) => void;
  onToggleWatchlist: (title: TitleItem) => void;
  onClearFilters?: () => void;
}

export function CatalogBrowser({
  heading,
  subtitle,
  titles,
  selectedGenre,
  onSelectGenre,
  showGenreFilter,
  watchlistIds,
  onWatchNow,
  onOpenDetails,
  onToggleWatchlist,
  onClearFilters,
}: CatalogBrowserProps) {
  return (
    <section className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
            {heading}
          </h1>
          <p className="text-sm text-zinc-400 mt-1">{subtitle}</p>
        </div>

        {showGenreFilter && (
          <div
            role="tablist"
            aria-label="Filter by genre"
            className="flex flex-wrap items-center gap-1.5 bg-[#121216] p-1 rounded-xl border border-white/10"
          >
            {GENRE_CATEGORIES.map((genre) => {
              const active = selectedGenre === genre;
              return (
                <button
                  key={genre}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectGenre(genre)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    active ? 'bg-[#e50914] text-white' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {genre}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {titles.length === 0 ? (
        <div className="bg-[#121216] border border-white/10 rounded-2xl p-12 text-center space-y-4">
          <p className="font-display text-xl font-bold text-white">
            No matching titles found
          </p>
          <p className="text-sm text-zinc-400 max-w-md mx-auto">
            Try clearing your search query or switching to another genre category.
          </p>
          {onClearFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="px-5 py-2.5 bg-[#e50914] hover:bg-[#c80812] text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5">
          {titles.map((item) => {
            const inList = watchlistIds.includes(item.id);
            return (
              <article key={item.id} className="group flex flex-col">
                <div className="relative aspect-[3/4] rounded-xl overflow-hidden bg-[#121216] border border-white/[0.08] group-hover:border-white/25 transition-all">
                  <button
                    type="button"
                    onClick={() => onOpenDetails(item)}
                    aria-label={`View details for ${item.title}`}
                    className="block w-full h-full cursor-pointer"
                  >
                    <TitleArtwork
                      title={item}
                      variant="poster"
                      className="group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </button>
                  <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/90 via-black/55 to-transparent opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onWatchNow(item)}
                      aria-label={`Watch ${item.title}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#e50914] text-white text-xs font-semibold rounded-md cursor-pointer"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      Play
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleWatchlist(item)}
                      aria-label={inList ? `Remove ${item.title} from My List` : `Add ${item.title} to My List`}
                      className="p-1.5 rounded-md bg-black/75 border border-white/20 text-white cursor-pointer"
                    >
                      {inList ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Plus className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenDetails(item)}
                  className="mt-2.5 text-left cursor-pointer"
                >
                  <h2 className="text-sm font-semibold text-white group-hover:text-[#e50914] truncate">
                    {item.title}
                  </h2>
                  <p className="text-xs text-zinc-400 mt-0.5 truncate tabular-nums">
                    {item.releaseYear} · {item.genres[0] || 'Cinema'} · ★ {item.rating}
                  </p>
                </button>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
