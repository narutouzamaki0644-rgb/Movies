import { useRef } from 'react';
import { Check, ChevronLeft, ChevronRight, Play, Plus } from 'lucide-react';
import type { TitleItem } from '../types/cineflix';
import { TitleArtwork } from './TitleArtwork';

interface TitleRowProps {
  heading: string;
  titles: TitleItem[];
  watchlistIds: string[];
  onWatchNow: (title: TitleItem) => void;
  onOpenDetails: (title: TitleItem) => void;
  onToggleWatchlist: (title: TitleItem) => void;
  onSeeAll?: () => void;
}

export function TitleRow({
  heading,
  titles,
  watchlistIds,
  onWatchNow,
  onOpenDetails,
  onToggleWatchlist,
  onSeeAll,
}: TitleRowProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  if (titles.length === 0) return null;

  const scrollShelf = (direction: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = Math.max(320, el.clientWidth * 0.75);
    el.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: 'smooth',
    });
  };

  return (
    <section className="max-w-[1440px] mx-auto px-4 sm:px-8 py-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white">
          {heading}
        </h2>
        <div className="flex items-center gap-2">
          {onSeeAll && (
            <button
              type="button"
              onClick={onSeeAll}
              className="text-xs font-semibold text-zinc-400 hover:text-white mr-2 whitespace-nowrap cursor-pointer"
            >
              Browse All
            </button>
          )}
          <button
            type="button"
            aria-label={`Scroll ${heading} left`}
            onClick={() => scrollShelf('left')}
            className="hidden sm:inline-flex p-2 rounded-lg bg-[#141419] border border-white/10 text-zinc-300 hover:text-white hover:border-white/25 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label={`Scroll ${heading} right`}
            onClick={() => scrollShelf('right')}
            className="hidden sm:inline-flex p-2 rounded-lg bg-[#141419] border border-white/10 text-zinc-300 hover:text-white hover:border-white/25 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="shelf-scroll flex gap-4 overflow-x-auto pb-3 snap-x snap-mandatory"
      >
        {titles.map((item) => {
          const inList = watchlistIds.includes(item.id);
          return (
            <article
              key={item.id}
              className="group relative flex-none w-[172px] sm:w-[205px] snap-start flex flex-col"
            >
              <div className="relative aspect-[3/4] rounded-xl overflow-hidden bg-[#121216] border border-white/[0.08] group-hover:border-white/25 transition-all duration-200">
                <button
                  type="button"
                  onClick={() => onOpenDetails(item)}
                  aria-label={`View details for ${item.title}`}
                  className="block w-full h-full text-left cursor-pointer"
                >
                  <TitleArtwork
                    title={item}
                    variant="poster"
                    className="group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </button>

                {/* Hover Quick Actions */}
                <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/90 via-black/55 to-transparent opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onWatchNow(item)}
                    aria-label={`Watch ${item.title}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#e50914] hover:bg-[#c80812] text-white text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    Play
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleWatchlist(item)}
                    aria-label={inList ? `Remove ${item.title} from My List` : `Add ${item.title} to My List`}
                    className="p-1.5 rounded-md bg-black/70 hover:bg-black text-white border border-white/20 cursor-pointer"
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
                <h3 className="text-sm font-semibold text-white group-hover:text-[#e50914] transition-colors truncate">
                  {item.title}
                </h3>
                {/* Zero-pill unboxed metadata */}
                <p className="text-xs text-zinc-400 mt-0.5 truncate tabular-nums">
                  {item.releaseYear} · {item.genres[0] || 'Cinema'} · ★ {item.rating}
                </p>
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}
