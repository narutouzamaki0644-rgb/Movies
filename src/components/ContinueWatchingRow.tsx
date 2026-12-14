import { Play } from 'lucide-react';
import type { TitleItem, WatchHistoryItem } from '../types/cineflix';
import { formatPlayerTime } from '../utils/catalogLogic';
import { TitleArtwork } from './TitleArtwork';

interface ContinueWatchingRowProps {
  titles: TitleItem[];
  historyItems: WatchHistoryItem[];
  onResume: (title: TitleItem, episodeId?: string) => void;
}

export function ContinueWatchingRow({
  titles,
  historyItems,
  onResume,
}: ContinueWatchingRowProps) {
  const active = historyItems.filter((h) => !h.completed && h.progressSeconds > 2);
  if (active.length === 0) return null;

  return (
    <section className="max-w-[1440px] mx-auto px-4 sm:px-8 py-6">
      <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white mb-4">
        Continue Watching
      </h2>
      <div className="shelf-scroll flex gap-4 overflow-x-auto pb-3">
        {active.map((entry) => {
          const titleObj = titles.find((t) => t.id === entry.titleId);
          if (!titleObj) return null;
          const pct =
            entry.durationSeconds > 0
              ? Math.min(100, Math.round((entry.progressSeconds / entry.durationSeconds) * 100))
              : 15;

          return (
            <button
              key={entry.id}
              type="button"
              onClick={() => onResume(titleObj, entry.episodeId)}
              className="group flex-none w-[260px] sm:w-[290px] text-left bg-[#121216] border border-white/10 hover:border-white/30 rounded-xl overflow-hidden transition-colors cursor-pointer"
            >
              <div className="relative aspect-video bg-black">
                <TitleArtwork title={titleObj} variant="backdrop" />
                <div className="absolute inset-0 bg-black/35 group-hover:bg-black/20 flex items-center justify-center transition-colors">
                  <span className="w-11 h-11 rounded-full bg-black/75 border border-white/30 flex items-center justify-center text-white">
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  </span>
                </div>
                <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
                  <div className="h-full bg-[#e50914]" style={{ width: `${pct}%` }} />
                </div>
              </div>
              <div className="p-3.5">
                <p className="text-sm font-semibold text-white truncate">{entry.titleName}</p>
                <p className="text-xs text-zinc-400 truncate mt-0.5 tabular-nums">
                  {entry.episodeTitle
                    ? `S${entry.seasonNumber} E${entry.episodeNumber} · ${entry.episodeTitle}`
                    : `Resume at ${formatPlayerTime(entry.progressSeconds)}`}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
