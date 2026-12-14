import { useEffect, useState } from 'react';
import { Check, Play, Plus, X } from 'lucide-react';
import type { EpisodeItem, TitleItem, WatchHistoryItem } from '../types/cineflix';
import { getRelatedTitles, getSeasonNumbers, sortEpisodes } from '../utils/catalogLogic';
import { TitleArtwork } from './TitleArtwork';

interface TitleDetailModalProps {
  title: TitleItem;
  allTitles: TitleItem[];
  episodes: EpisodeItem[];
  loadingEpisodes: boolean;
  watchlistIds: string[];
  historyItems: WatchHistoryItem[];
  onClose: () => void;
  onWatchTitle: (title: TitleItem, episode?: EpisodeItem) => void;
  onToggleWatchlist: (title: TitleItem) => void;
  onSelectRelated: (title: TitleItem) => void;
}

export function TitleDetailModal({
  title,
  allTitles,
  episodes,
  loadingEpisodes,
  watchlistIds,
  historyItems,
  onClose,
  onWatchTitle,
  onToggleWatchlist,
  onSelectRelated,
}: TitleDetailModalProps) {
  const orderedEpisodes = sortEpisodes(episodes);
  const seasons = getSeasonNumbers(orderedEpisodes);
  const [selectedSeason, setSelectedSeason] = useState<number>(seasons[0] ?? 1);

  useEffect(() => {
    if (seasons.length > 0 && !seasons.includes(selectedSeason)) {
      setSelectedSeason(seasons[0]);
    }
  }, [seasons, selectedSeason]);

  const seasonEpisodes = orderedEpisodes.filter((ep) => ep.seasonNumber === selectedSeason);
  const related = getRelatedTitles(allTitles, title, 6);
  const inList = watchlistIds.includes(title.id);

  // Check if user has resume progress for this title
  const activeHistory = historyItems.find((h) => h.titleId === title.id && !h.completed);
  const resumeEpisode = activeHistory?.episodeId
    ? orderedEpisodes.find((e) => e.id === activeHistory.episodeId)
    : undefined;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title.title} details`}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm overflow-y-auto p-3 sm:p-6 flex justify-center items-start"
    >
      <div className="relative w-full max-w-5xl bg-[#111116] border border-white/10 rounded-2xl overflow-hidden my-4 shadow-2xl">
        <button
          type="button"
          aria-label="Close details"
          onClick={onClose}
          className="absolute top-4 right-4 z-20 p-2.5 rounded-full bg-black/70 hover:bg-black text-white border border-white/15 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Backdrop Hero */}
        <div className="relative h-64 sm:h-96 w-full bg-[#09090d]">
          <TitleArtwork title={title} variant="backdrop" />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#111116] via-[#111116]/40 to-transparent"
          />
          <div className="absolute bottom-6 left-6 right-6 flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-zinc-300">
              <span className="text-[#e50914] font-semibold">
                {title.type === 'series' ? 'Web Series' : 'Movie'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{title.releaseYear}</span>
              <span aria-hidden="true">·</span>
              <span>{title.duration}</span>
              <span aria-hidden="true">·</span>
              <span>{title.maturityRating}</span>
              <span aria-hidden="true">·</span>
              <span className="text-amber-400 tabular-nums">★ {title.rating}</span>
            </div>

            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white leading-tight">
              {title.title}
            </h2>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-8">
          {/* Primary Actions & Synopsis */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            <div className="lg:col-span-2 space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    onWatchTitle(
                      title,
                      title.type === 'series' ? (resumeEpisode ?? orderedEpisodes[0]) : undefined,
                    )
                  }
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#e50914] hover:bg-[#c80812] text-white text-sm font-semibold rounded-lg whitespace-nowrap cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                  {activeHistory ? 'Resume Watching' : 'Watch Now'}
                </button>

                <button
                  type="button"
                  onClick={() => onToggleWatchlist(title)}
                  aria-pressed={inList}
                  className="inline-flex items-center gap-2 px-5 py-3 bg-[#1a1a22] hover:bg-[#23232e] border border-white/15 text-white text-sm font-semibold rounded-lg whitespace-nowrap cursor-pointer"
                >
                  {inList ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                      In My List
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      Add to My List
                    </>
                  )}
                </button>
              </div>

              <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
                {title.description}
              </p>
            </div>

            <div className="bg-[#16161d] border border-white/[0.08] rounded-xl p-4 space-y-2.5 text-sm">
              <div>
                <span className="text-zinc-400">Genres: </span>
                <span className="text-white">{title.genres.join(' · ')}</span>
              </div>
              <div>
                <span className="text-zinc-400">Playback Quality: </span>
                <span className="text-white">{(title.qualities || ['1080p', '720p']).join(', ')}</span>
              </div>
              <div>
                <span className="text-zinc-400">Subtitles: </span>
                <span className="text-white">{title.subtitleUrl ? 'English (WebVTT)' : 'Available when provided'}</span>
              </div>
            </div>
          </div>

          {/* Season & Episode Listings for Web Series */}
          {title.type === 'series' && (
            <div className="border-t border-white/10 pt-6">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                <h3 className="font-display text-xl font-bold text-white">Episodes</h3>
                {seasons.length > 0 && (
                  <div className="flex items-center gap-1.5 bg-[#181820] p-1 rounded-lg border border-white/10">
                    {seasons.map((seasonNum) => (
                      <button
                        key={seasonNum}
                        type="button"
                        onClick={() => setSelectedSeason(seasonNum)}
                        className={`px-3.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                          selectedSeason === seasonNum
                            ? 'bg-[#e50914] text-white'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        Season {seasonNum}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {loadingEpisodes ? (
                <div className="space-y-3">
                  {[1, 2].map((skeleton) => (
                    <div
                      key={skeleton}
                      className="h-24 rounded-xl bg-white/5 animate-pulse"
                    />
                  ))}
                </div>
              ) : seasonEpisodes.length === 0 ? (
                <p className="text-sm text-zinc-400 py-6">
                  No episodes published for Season {selectedSeason} yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {seasonEpisodes.map((ep) => {
                    const epProgress = historyItems.find(
                      (h) => h.titleId === title.id && h.episodeId === ep.id,
                    );
                    const pct =
                      epProgress && epProgress.durationSeconds > 0
                        ? Math.min(100, Math.round((epProgress.progressSeconds / epProgress.durationSeconds) * 100))
                        : 0;

                    return (
                      <div
                        key={ep.id}
                        className="flex flex-col sm:flex-row gap-4 p-3.5 rounded-xl bg-[#16161d] border border-white/[0.07] hover:border-white/20 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => onWatchTitle(title, ep)}
                          aria-label={`Play Season ${ep.seasonNumber} Episode ${ep.episodeNumber}: ${ep.title}`}
                          className="relative w-full sm:w-44 aspect-video rounded-lg overflow-hidden bg-black shrink-0 group cursor-pointer"
                        >
                          <TitleArtwork
                            title={title}
                            variant="backdrop"
                            imageUrlOverride={ep.thumbnailUrl}
                          />
                          <div className="absolute inset-0 bg-black/35 group-hover:bg-black/20 flex items-center justify-center transition-colors">
                            <span className="w-10 h-10 rounded-full bg-black/70 border border-white/30 flex items-center justify-center text-white">
                              <Play className="w-4 h-4 fill-current ml-0.5" />
                            </span>
                          </div>
                          {pct > 0 && (
                            <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
                              <div className="h-full bg-[#e50914]" style={{ width: `${pct}%` }} />
                            </div>
                          )}
                        </button>

                        <div className="flex-1 min-w-0 flex flex-col justify-center">
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <h4 className="text-sm sm:text-base font-semibold text-white truncate">
                              {ep.episodeNumber}. {ep.title}
                            </h4>
                            <span className="text-xs font-mono text-zinc-400 shrink-0 tabular-nums">
                              {ep.durationMinutes}m
                            </span>
                          </div>
                          <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed line-clamp-2 mb-2.5">
                            {ep.description}
                          </p>
                          <div>
                            <button
                              type="button"
                              onClick={() => onWatchTitle(title, ep)}
                              className="text-xs font-semibold text-[#e50914] hover:text-white transition-colors cursor-pointer"
                            >
                              {pct > 0 && !epProgress?.completed ? 'Resume Episode →' : 'Watch Episode →'}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Related Titles */}
          {related.length > 0 && (
            <div className="border-t border-white/10 pt-6">
              <h3 className="font-display text-xl font-bold text-white mb-4">
                More Like This
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                {related.map((rel) => (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => onSelectRelated(rel)}
                    className="group text-left cursor-pointer"
                  >
                    <div className="aspect-[3/4] rounded-lg overflow-hidden bg-[#16161d] border border-white/10 group-hover:border-white/30 mb-1.5">
                      <TitleArtwork title={rel} variant="poster" />
                    </div>
                    <p className="text-xs font-semibold text-white truncate group-hover:text-[#e50914]">
                      {rel.title}
                    </p>
                    <p className="text-[11px] text-zinc-400 tabular-nums">
                      {rel.releaseYear} · ★ {rel.rating}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
