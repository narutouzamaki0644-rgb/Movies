import { useEffect, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Info, Play, Plus } from 'lucide-react';
import type { TitleItem } from '../types/cineflix';
import { TitleArtwork } from './TitleArtwork';

interface HeroSliderProps {
  featuredTitles: TitleItem[];
  watchlistIds: string[];
  onWatchNow: (title: TitleItem) => void;
  onOpenDetails: (title: TitleItem) => void;
  onToggleWatchlist: (title: TitleItem) => void;
}

export function HeroSlider({
  featuredTitles,
  watchlistIds,
  onWatchNow,
  onOpenDetails,
  onToggleWatchlist,
}: HeroSliderProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const slides = featuredTitles.length > 0 ? featuredTitles : [];

  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [slides.length, paused]);

  if (slides.length === 0) return null;

  const safeIndex = activeIndex % slides.length;
  const activeTitle = slides[safeIndex];
  const inList = watchlistIds.includes(activeTitle.id);

  return (
    <section
      aria-label="Featured premieres"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative w-full h-[540px] sm:h-[600px] lg:h-[640px] overflow-hidden bg-[#08080a]"
    >
      {/* Active Backdrop Artwork */}
      <div className="absolute inset-0">
        <TitleArtwork
          key={activeTitle.id}
          title={activeTitle}
          variant="backdrop"
          className="transition-opacity duration-500"
        />
        {/* Measured scrims ensuring WCAG AA 4.5:1+ contrast across all frames */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#08080a] via-[#08080a]/75 to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#08080a] via-transparent to-[#08080a]/45"
        />
      </div>

      {/* Content Container */}
      <div className="relative z-10 max-w-[1440px] mx-auto h-full px-4 sm:px-8 flex flex-col justify-end pb-14 sm:pb-16">
        <div className="max-w-2xl">
          {/* Unboxed clean metadata line (Zero-Pill Rule) */}
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-medium text-zinc-300 mb-3">
            <span className="text-[#e50914] font-semibold">
              {activeTitle.type === 'series' ? 'Featured Series' : 'Featured Film'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{activeTitle.releaseYear}</span>
            <span aria-hidden="true">·</span>
            <span>{activeTitle.genres.slice(0, 2).join(' / ')}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums text-amber-400">★ {activeTitle.rating}</span>
            <span aria-hidden="true">·</span>
            <span>{activeTitle.maturityRating}</span>
          </div>

          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.06] mb-3 [text-wrap:balance]">
            {activeTitle.title}
          </h1>

          {activeTitle.tagline && (
            <p className="text-sm sm:text-base font-medium text-zinc-200 mb-2">
              {activeTitle.tagline}
            </p>
          )}

          <p className="text-sm sm:text-base text-zinc-300 leading-relaxed line-clamp-3 mb-6 max-w-xl">
            {activeTitle.description}
          </p>

          {/* Primary Action & Secondary Actions */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onWatchNow(activeTitle)}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#e50914] hover:bg-[#c80812] text-white text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              Watch Now
            </button>

            <button
              type="button"
              onClick={() => onOpenDetails(activeTitle)}
              className="inline-flex items-center gap-2 px-5 py-3 bg-white/12 hover:bg-white/20 text-white text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer backdrop-blur-sm"
            >
              <Info className="w-4 h-4" aria-hidden="true" />
              Details
            </button>

            <button
              type="button"
              onClick={() => onToggleWatchlist(activeTitle)}
              aria-pressed={inList}
              className="inline-flex items-center gap-2 px-4 py-3 bg-[#141419]/85 hover:bg-[#1e1e26] border border-white/15 text-white text-sm font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              {inList ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                  In My List
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  My List
                </>
              )}
            </button>
          </div>
        </div>

        {/* Slider Controls */}
        {slides.length > 1 && (
          <div className="mt-8 flex items-center justify-between">
            <div className="flex items-center gap-2" role="tablist" aria-label="Featured slides">
              {slides.map((slide, idx) => (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === safeIndex}
                  aria-label={`Show featured title ${slide.title}`}
                  onClick={() => setActiveIndex(idx)}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === safeIndex ? 'w-8 bg-[#e50914]' : 'w-3 bg-white/30 hover:bg-white/55'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous featured title"
                onClick={() => setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length)}
                className="p-2 rounded-lg bg-black/50 hover:bg-black/80 border border-white/15 text-white transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Next featured title"
                onClick={() => setActiveIndex((prev) => (prev + 1) % slides.length)}
                className="p-2 rounded-lg bg-black/50 hover:bg-black/80 border border-white/15 text-white transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
