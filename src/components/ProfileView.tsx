import { LogOut, Play, ShieldCheck, Trash2 } from 'lucide-react';
import type { TitleItem, UserProfile, WatchHistoryItem } from '../types/cineflix';
import { formatPlayerTime } from '../utils/catalogLogic';
import { TitleArtwork } from './TitleArtwork';

interface ProfileViewProps {
  userProfile: UserProfile | null;
  titles: TitleItem[];
  watchlistIds: string[];
  historyItems: WatchHistoryItem[];
  onOpenAuth: () => void;
  onSignOut: () => void;
  onOpenAdmin: () => void;
  onWatchTitle: (title: TitleItem, episodeId?: string) => void;
  onOpenDetails: (title: TitleItem) => void;
  onRemoveFromWatchlist: (title: TitleItem) => void;
}

export function ProfileView({
  userProfile,
  titles,
  watchlistIds,
  historyItems,
  onOpenAuth,
  onSignOut,
  onOpenAdmin,
  onWatchTitle,
  onOpenDetails,
  onRemoveFromWatchlist,
}: ProfileViewProps) {
  const watchlistTitles = titles.filter((t) => watchlistIds.includes(t.id));
  const continueItems = historyItems.filter((h) => !h.completed && h.progressSeconds > 2);

  if (!userProfile) {
    return (
      <section className="max-w-3xl mx-auto px-4 sm:px-8 py-16 text-center">
        <h1 className="font-display text-3xl font-bold text-white mb-3">
          Sign in to access your CineFlix profile
        </h1>
        <p className="text-sm text-zinc-400 mb-6">
          Your personal Watchlist, Continue Watching progress, and Watch History sync automatically across devices once signed in.
        </p>
        <button
          type="button"
          onClick={onOpenAuth}
          className="px-6 py-3 bg-[#e50914] hover:bg-[#c80812] text-white text-sm font-semibold rounded-lg cursor-pointer"
        >
          Sign In with Google
        </button>
      </section>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 space-y-10">
      {/* Account Summary Header */}
      <section className="bg-[#121216] border border-white/10 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          {userProfile.photoURL ? (
            <img
              src={userProfile.photoURL}
              alt={userProfile.displayName}
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-full object-cover border border-white/15"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-[#1e1e26] flex items-center justify-center font-display text-xl font-bold text-white">
              {userProfile.displayName.charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="font-display text-2xl font-bold text-white">
              {userProfile.displayName}
            </h1>
            <p className="text-sm text-zinc-400">
              {userProfile.email} · {userProfile.role === 'admin' ? 'Administrator' : 'Member'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {userProfile.role === 'admin' && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white text-black text-xs font-semibold rounded-lg hover:bg-zinc-200 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-[#e50914]" aria-hidden="true" />
              Open Admin Dashboard
            </button>
          )}
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1b1b22] hover:bg-[#25252e] border border-white/15 text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            Sign Out
          </button>
        </div>
      </section>

      {/* Continue Watching */}
      <section>
        <h2 className="font-display text-2xl font-bold text-white mb-4">
          Continue Watching
        </h2>
        {continueItems.length === 0 ? (
          <p className="text-sm text-zinc-400 bg-[#121216] border border-white/[0.08] rounded-xl p-6">
            Movies and episodes you pause mid-stream appear here so you can pick up right where you left off.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {continueItems.map((entry) => {
              const titleObj = titles.find((t) => t.id === entry.titleId);
              if (!titleObj) return null;
              const pct =
                entry.durationSeconds > 0
                  ? Math.min(100, Math.round((entry.progressSeconds / entry.durationSeconds) * 100))
                  : 0;
              return (
                <div
                  key={entry.id}
                  className="bg-[#121216] border border-white/10 rounded-xl overflow-hidden flex flex-col"
                >
                  <div className="relative aspect-video bg-black">
                    <TitleArtwork title={titleObj} variant="backdrop" />
                    <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
                      <div className="h-full bg-[#e50914]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-white truncate">{entry.titleName}</h3>
                      <p className="text-xs text-zinc-400 truncate">
                        {entry.episodeTitle
                          ? `S${entry.seasonNumber} E${entry.episodeNumber} · ${entry.episodeTitle}`
                          : `${formatPlayerTime(entry.progressSeconds)} watched`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onWatchTitle(titleObj, entry.episodeId)}
                      className="w-full py-2 bg-[#e50914] hover:bg-[#c80812] text-white text-xs font-semibold rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      Resume
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* My Watchlist */}
      <section>
        <h2 className="font-display text-2xl font-bold text-white mb-4">
          My Watchlist ({watchlistTitles.length})
        </h2>
        {watchlistTitles.length === 0 ? (
          <p className="text-sm text-zinc-400 bg-[#121216] border border-white/[0.08] rounded-xl p-6">
            Your watchlist is empty. Select “My List” on any movie or web series to save it here.
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
            {watchlistTitles.map((item) => (
              <div key={item.id} className="group flex flex-col">
                <button
                  type="button"
                  onClick={() => onOpenDetails(item)}
                  className="aspect-[3/4] rounded-xl overflow-hidden bg-[#121216] border border-white/10 group-hover:border-white/30 mb-2 cursor-pointer"
                >
                  <TitleArtwork title={item} variant="poster" />
                </button>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">{item.title}</p>
                    <p className="text-[11px] text-zinc-400 tabular-nums">{item.releaseYear}</p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${item.title} from watchlist`}
                    onClick={() => onRemoveFromWatchlist(item)}
                    className="p-1.5 text-zinc-400 hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Watch History */}
      <section>
        <h2 className="font-display text-2xl font-bold text-white mb-4">
          Watch History
        </h2>
        {historyItems.length === 0 ? (
          <p className="text-sm text-zinc-400 bg-[#121216] border border-white/[0.08] rounded-xl p-6">
            No playback history recorded yet.
          </p>
        ) : (
          <div className="bg-[#121216] border border-white/10 rounded-xl divide-y divide-white/[0.06]">
            {historyItems.map((entry) => {
              const titleObj = titles.find((t) => t.id === entry.titleId);
              return (
                <div
                  key={entry.id}
                  className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">
                      {entry.titleName}
                      {entry.episodeTitle ? ` — S${entry.seasonNumber} E${entry.episodeNumber}: ${entry.episodeTitle}` : ''}
                    </p>
                    <p className="text-xs text-zinc-400 tabular-nums">
                      {entry.completed ? 'Completed' : `Paused at ${formatPlayerTime(entry.progressSeconds)}`} ·{' '}
                      {new Date(entry.updatedAt).toLocaleDateString()}
                    </p>
                  </div>
                  {titleObj && (
                    <button
                      type="button"
                      onClick={() => onWatchTitle(titleObj, entry.episodeId)}
                      className="px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white cursor-pointer"
                    >
                      {entry.completed ? 'Rewatch' : 'Resume'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
