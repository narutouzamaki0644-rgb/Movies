import { useCallback, useEffect, useMemo, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { HeroSlider } from './components/HeroSlider';
import { TitleRow } from './components/TitleRow';
import { ContinueWatchingRow } from './components/ContinueWatchingRow';
import { TitleDetailModal } from './components/TitleDetailModal';
import { VideoPlayerModal } from './components/VideoPlayerModal';
import { CatalogBrowser } from './components/CatalogBrowser';
import { AuthModal } from './components/AuthModal';
import { ProfileView } from './components/ProfileView';
import { AdminDashboard } from './components/AdminDashboard';
import { SEED_EPISODES, SEED_TITLES } from './data/seedCatalog';
import {
  ensureUserProfile,
  fetchCatalogFromFirestore,
  fetchSeriesEpisodes,
  fetchUserHistory,
  fetchUserWatchlist,
  signOutUser,
  subscribeToAuth,
  toggleWatchlistInFirestore,
  upsertWatchHistoryInFirestore,
} from './lib/firebase';
import type {
  ActiveView,
  EpisodeItem,
  GenreCategory,
  TitleItem,
  UserProfile,
  WatchHistoryItem,
} from './types/cineflix';
import { filterCatalog, isAdminPathname, sortEpisodes } from './utils/catalogLogic';

const LOCAL_WATCHLIST_KEY = 'cineflix_watchlist_v1';
const LOCAL_HISTORY_KEY = 'cineflix_history_v1';

function readLocalWatchlist(): string[] {
  try {
    const raw = localStorage.getItem(LOCAL_WATCHLIST_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function readLocalHistory(): WatchHistoryItem[] {
  try {
    const raw = localStorage.getItem(LOCAL_HISTORY_KEY);
    return raw ? (JSON.parse(raw) as WatchHistoryItem[]) : [];
  } catch {
    return [];
  }
}

function groupSeedEpisodes(): Record<string, EpisodeItem[]> {
  const map: Record<string, EpisodeItem[]> = {};
  for (const ep of SEED_EPISODES) {
    if (!map[ep.seriesId]) map[ep.seriesId] = [];
    map[ep.seriesId].push(ep);
  }
  return map;
}

function CineFlixApp() {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/',
  );
  const [activeView, setActiveView] = useState<ActiveView>('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState<GenreCategory>('All');

  useEffect(() => {
    const handlePopState = () => {
      setPathname(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateToPath = useCallback((nextPath: string) => {
    if (typeof window !== 'undefined' && window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setPathname(nextPath);
    setSearchQuery('');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const isAdminRoute = isAdminPathname(pathname);

  const [titles, setTitles] = useState<TitleItem[]>(SEED_TITLES);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [episodesBySeries, setEpisodesBySeries] = useState<Record<string, EpisodeItem[]>>(
    groupSeedEpisodes,
  );
  const [loadingEpisodes, setLoadingEpisodes] = useState(false);

  // Auth & User State
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Personalization State
  const [watchlistIds, setWatchlistIds] = useState<string[]>(readLocalWatchlist);
  const [historyItems, setHistoryItems] = useState<WatchHistoryItem[]>(readLocalHistory);

  // Active Modals
  const [detailTitle, setDetailTitle] = useState<TitleItem | null>(null);
  const [playingState, setPlayingState] = useState<{
    title: TitleItem;
    episode?: EpisodeItem;
  } | null>(null);

  const loadCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    try {
      const firestoreTitles = await fetchCatalogFromFirestore();
      if (firestoreTitles.length > 0) {
        // Merge artworkThemes from seed catalog when IDs match
        const seedThemeMap = new Map(SEED_TITLES.map((s) => [s.id, s.artworkTheme]));
        setTitles(
          firestoreTitles.map((t) => ({
            ...t,
            artworkTheme: t.artworkTheme || seedThemeMap.get(t.id),
          })),
        );
      } else {
        setTitles(SEED_TITLES);
      }
    } catch {
      // Retain deterministic seed catalog if Firestore is unreachable or empty
      setTitles(SEED_TITLES);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  const loadSeriesEpisodes = useCallback(async (seriesId: string) => {
    setLoadingEpisodes(true);
    try {
      const eps = await fetchSeriesEpisodes(seriesId);
      if (eps.length > 0) {
        setEpisodesBySeries((prev) => ({ ...prev, [seriesId]: sortEpisodes(eps) }));
      }
    } catch {
      // Keep seeded episodes if subcollection hasn't been synced yet
    } finally {
      setLoadingEpisodes(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    const unsubscribe = subscribeToAuth(async (firebaseUser) => {
      if (!firebaseUser) {
        setUserProfile(null);
        setWatchlistIds(readLocalWatchlist());
        setHistoryItems(readLocalHistory());
        setAuthReady(true);
        return;
      }

      try {
        const profile = await ensureUserProfile(firebaseUser);
        setUserProfile(profile);
        const [cloudWatchlist, cloudHistory] = await Promise.all([
          fetchUserWatchlist(firebaseUser.uid),
          fetchUserHistory(firebaseUser.uid),
        ]);
        setWatchlistIds(cloudWatchlist);
        setHistoryItems(cloudHistory);
      } catch (err) {
        console.error('Auth profile sync issue:', err);
      } finally {
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, []);

  const handleOpenDetails = useCallback(
    (item: TitleItem) => {
      setDetailTitle(item);
      if (item.type === 'series') {
        void loadSeriesEpisodes(item.id);
      }
    },
    [loadSeriesEpisodes],
  );

  const handleWatchTitle = useCallback(
    (item: TitleItem, episodeOrId?: EpisodeItem | string) => {
      if (item.type === 'series') {
        const seriesEps = sortEpisodes(episodesBySeries[item.id] || []);
        void loadSeriesEpisodes(item.id);
        let chosen: EpisodeItem | undefined;
        if (typeof episodeOrId === 'string') {
          chosen = seriesEps.find((e) => e.id === episodeOrId) ?? seriesEps[0];
        } else if (episodeOrId) {
          chosen = episodeOrId;
        } else {
          const paused = historyItems.find((h) => h.titleId === item.id && !h.completed);
          chosen =
            (paused?.episodeId && seriesEps.find((e) => e.id === paused.episodeId)) ||
            seriesEps[0];
        }
        setPlayingState({ title: item, episode: chosen });
      } else {
        setPlayingState({ title: item });
      }
    },
    [episodesBySeries, historyItems, loadSeriesEpisodes],
  );

  const handleToggleWatchlist = useCallback(
    async (item: TitleItem) => {
      const exists = watchlistIds.includes(item.id);
      const nextIds = exists
        ? watchlistIds.filter((id) => id !== item.id)
        : [item.id, ...watchlistIds];
      setWatchlistIds(nextIds);

      if (userProfile) {
        await toggleWatchlistInFirestore(userProfile.uid, item.id, !exists);
      } else {
        localStorage.setItem(LOCAL_WATCHLIST_KEY, JSON.stringify(nextIds));
      }
    },
    [userProfile, watchlistIds],
  );

  const handleSaveProgress = useCallback(
    async (
      title: TitleItem,
      episode: EpisodeItem | undefined,
      progressSeconds: number,
      durationSeconds: number,
      completed: boolean,
    ) => {
      const historyId = episode ? `${title.id}__${episode.id}` : title.id;
      const entry: WatchHistoryItem = {
        id: historyId,
        userId: userProfile?.uid || 'guest',
        titleId: title.id,
        episodeId: episode?.id,
        seasonNumber: episode?.seasonNumber,
        episodeNumber: episode?.episodeNumber,
        titleName: title.title,
        episodeTitle: episode?.title,
        posterUrl: title.posterUrl || title.backdropUrl || '/src/assets/images/poster_solar_drift_1797240563144.jpg',
        mediaType: title.type,
        progressSeconds,
        durationSeconds,
        completed,
        updatedAt: new Date().toISOString(),
      };

      setHistoryItems((prev) => {
        const filtered = prev.filter((x) => x.id !== historyId);
        const updated = [entry, ...filtered].slice(0, 40);
        if (!userProfile) {
          localStorage.setItem(LOCAL_HISTORY_KEY, JSON.stringify(updated));
        }
        return updated;
      });

      if (userProfile) {
        try {
          await upsertWatchHistoryInFirestore(userProfile.uid, entry);
        } catch (err) {
          console.error('Watch history sync error:', err);
        }
      }
    },
    [userProfile],
  );

  const handleSignOut = async () => {
    await signOutUser();
    setUserProfile(null);
    setActiveView('home');
  };

  // Filtered Views
  const isSearching = searchQuery.trim().length > 0;
  const searchResults = useMemo(
    () => filterCatalog(titles, { query: searchQuery, genre: selectedGenre }),
    [titles, searchQuery, selectedGenre],
  );

  const featuredTitles = useMemo(() => titles.filter((t) => t.featured), [titles]);
  const trendingTitles = useMemo(() => titles.filter((t) => t.trending), [titles]);
  const seriesTitles = useMemo(() => titles.filter((t) => t.type === 'series'), [titles]);
  const movieTitles = useMemo(() => titles.filter((t) => t.type === 'movie'), [titles]);
  const recentTitles = useMemo(() => titles.filter((t) => t.recentlyAdded), [titles]);
  const recommendedTitles = useMemo(() => titles.filter((t) => t.recommended), [titles]);

  const activeResumeSeconds = useMemo(() => {
    if (!playingState) return 0;
    const match = historyItems.find((h) =>
      playingState.episode
        ? h.titleId === playingState.title.id && h.episodeId === playingState.episode.id
        : h.titleId === playingState.title.id,
    );
    return match?.progressSeconds ?? 0;
  }, [historyItems, playingState]);

  if (isAdminRoute) {
    return (
      <>
        <AdminDashboard
          authReady={authReady}
          userProfile={userProfile}
          titles={titles}
          episodesBySeries={episodesBySeries}
          onRefreshCatalog={loadCatalog}
          onRefreshSeriesEpisodes={loadSeriesEpisodes}
          onExitAdmin={() => {
            setActiveView('home');
            navigateToPath('/');
          }}
          onOpenAuth={() => setAuthModalOpen(true)}
          onSignOut={handleSignOut}
        />
        {authModalOpen && <AuthModal onClose={() => setAuthModalOpen(false)} />}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#08080a] text-[#f4f4f6] flex flex-col">
      <Navbar
        activeView={activeView}
        onNavigate={(view) => {
          setActiveView(view);
          setSearchQuery('');
        }}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        userProfile={userProfile}
        onOpenAuth={() => setAuthModalOpen(true)}
        onOpenAdmin={() => navigateToPath('/admin')}
      />

      <main className="flex-1">
        {isSearching ? (
          <CatalogBrowser
            heading={`Results for “${searchQuery}”`}
            subtitle={`${searchResults.length} matching titles across movies and web series`}
            titles={searchResults}
            selectedGenre={selectedGenre}
            onSelectGenre={setSelectedGenre}
            showGenreFilter={true}
            watchlistIds={watchlistIds}
            onWatchNow={handleWatchTitle}
            onOpenDetails={handleOpenDetails}
            onToggleWatchlist={handleToggleWatchlist}
            onClearFilters={() => {
              setSearchQuery('');
              setSelectedGenre('All');
            }}
          />
        ) : activeView === 'home' ? (
          <>
            <HeroSlider
              featuredTitles={featuredTitles.length > 0 ? featuredTitles : titles.slice(0, 3)}
              watchlistIds={watchlistIds}
              onWatchNow={handleWatchTitle}
              onOpenDetails={handleOpenDetails}
              onToggleWatchlist={handleToggleWatchlist}
            />

            {loadingCatalog ? (
              <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div key={n} className="aspect-[3/4] rounded-xl bg-white/5 animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="pb-12 space-y-2">
                <ContinueWatchingRow
                  titles={titles}
                  historyItems={historyItems}
                  onResume={handleWatchTitle}
                />

                <TitleRow
                  heading="Trending Movies"
                  titles={trendingTitles.filter((t) => t.type === 'movie')}
                  watchlistIds={watchlistIds}
                  onWatchNow={handleWatchTitle}
                  onOpenDetails={handleOpenDetails}
                  onToggleWatchlist={handleToggleWatchlist}
                  onSeeAll={() => setActiveView('trending')}
                />

                <TitleRow
                  heading="Popular Web Series"
                  titles={seriesTitles}
                  watchlistIds={watchlistIds}
                  onWatchNow={handleWatchTitle}
                  onOpenDetails={handleOpenDetails}
                  onToggleWatchlist={handleToggleWatchlist}
                  onSeeAll={() => setActiveView('series')}
                />

                <TitleRow
                  heading="Recently Added"
                  titles={recentTitles}
                  watchlistIds={watchlistIds}
                  onWatchNow={handleWatchTitle}
                  onOpenDetails={handleOpenDetails}
                  onToggleWatchlist={handleToggleWatchlist}
                  onSeeAll={() => setActiveView('categories')}
                />

                <TitleRow
                  heading="Recommended For You"
                  titles={recommendedTitles}
                  watchlistIds={watchlistIds}
                  onWatchNow={handleWatchTitle}
                  onOpenDetails={handleOpenDetails}
                  onToggleWatchlist={handleToggleWatchlist}
                  onSeeAll={() => setActiveView('movies')}
                />
              </div>
            )}
          </>
        ) : activeView === 'movies' ? (
          <CatalogBrowser
            heading="Movies"
            subtitle="Feature films curated in 4K HDR across every genre"
            titles={filterCatalog(movieTitles, { genre: selectedGenre })}
            selectedGenre={selectedGenre}
            onSelectGenre={setSelectedGenre}
            showGenreFilter={true}
            watchlistIds={watchlistIds}
            onWatchNow={handleWatchTitle}
            onOpenDetails={handleOpenDetails}
            onToggleWatchlist={handleToggleWatchlist}
            onClearFilters={() => setSelectedGenre('All')}
          />
        ) : activeView === 'series' ? (
          <>
            <ContinueWatchingRow
              titles={titles}
              historyItems={historyItems.filter((h) => h.mediaType === 'series')}
              onResume={handleWatchTitle}
            />
            <CatalogBrowser
              heading="Web Series"
              subtitle="Original seasonal series with episode guides and seamless Next Episode playback"
              titles={filterCatalog(seriesTitles, { genre: selectedGenre })}
              selectedGenre={selectedGenre}
              onSelectGenre={setSelectedGenre}
              showGenreFilter={true}
              watchlistIds={watchlistIds}
              onWatchNow={handleWatchTitle}
              onOpenDetails={handleOpenDetails}
              onToggleWatchlist={handleToggleWatchlist}
              onClearFilters={() => setSelectedGenre('All')}
            />
          </>
        ) : activeView === 'trending' ? (
          <CatalogBrowser
            heading="Trending Now"
            subtitle="The most-watched movies and web series on CineFlix this week"
            titles={filterCatalog(trendingTitles, { genre: selectedGenre })}
            selectedGenre={selectedGenre}
            onSelectGenre={setSelectedGenre}
            showGenreFilter={true}
            watchlistIds={watchlistIds}
            onWatchNow={handleWatchTitle}
            onOpenDetails={handleOpenDetails}
            onToggleWatchlist={handleToggleWatchlist}
            onClearFilters={() => setSelectedGenre('All')}
          />
        ) : activeView === 'categories' ? (
          <CatalogBrowser
            heading="Browse by Category"
            subtitle="Explore Action, Comedy, Horror, Romance, Thriller, Sci-Fi, and Drama"
            titles={filterCatalog(titles, { genre: selectedGenre })}
            selectedGenre={selectedGenre}
            onSelectGenre={setSelectedGenre}
            showGenreFilter={true}
            watchlistIds={watchlistIds}
            onWatchNow={handleWatchTitle}
            onOpenDetails={handleOpenDetails}
            onToggleWatchlist={handleToggleWatchlist}
            onClearFilters={() => setSelectedGenre('All')}
          />
        ) : activeView === 'mylist' ? (
          <CatalogBrowser
            heading="My Watchlist"
            subtitle="Saved movies and web series ready whenever you are"
            titles={titles.filter((t) => watchlistIds.includes(t.id))}
            selectedGenre="All"
            onSelectGenre={() => {}}
            showGenreFilter={false}
            watchlistIds={watchlistIds}
            onWatchNow={handleWatchTitle}
            onOpenDetails={handleOpenDetails}
            onToggleWatchlist={handleToggleWatchlist}
          />
        ) : (
          <ProfileView
            userProfile={userProfile}
            titles={titles}
            watchlistIds={watchlistIds}
            historyItems={historyItems}
            onOpenAuth={() => setAuthModalOpen(true)}
            onSignOut={handleSignOut}
            onOpenAdmin={() => navigateToPath('/admin')}
            onWatchTitle={handleWatchTitle}
            onOpenDetails={handleOpenDetails}
            onRemoveFromWatchlist={handleToggleWatchlist}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-white/[0.06] bg-[#08080a] py-8 mt-auto">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-zinc-500">
          <div className="flex items-center gap-4">
            <span className="font-display text-sm font-bold text-zinc-200">
              Cine<span className="text-[#e50914]">Flix</span>
            </span>
            <span>© {new Date().getFullYear()} CineFlix Streaming. Licensed open-media previews.</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button type="button" onClick={() => setActiveView('movies')} className="hover:text-zinc-300 cursor-pointer">
              Movies
            </button>
            <button type="button" onClick={() => setActiveView('series')} className="hover:text-zinc-300 cursor-pointer">
              Web Series
            </button>
            <button type="button" onClick={() => setActiveView('mylist')} className="hover:text-zinc-300 cursor-pointer">
              My Watchlist
            </button>
            <button type="button" onClick={() => setActiveView('profile')} className="hover:text-zinc-300 cursor-pointer">
              {authReady && userProfile ? 'Profile' : 'Account'}
            </button>
          </div>
        </div>
      </footer>

      {/* Detail Modal */}
      {detailTitle && (
        <TitleDetailModal
          title={detailTitle}
          allTitles={titles}
          episodes={episodesBySeries[detailTitle.id] || []}
          loadingEpisodes={loadingEpisodes}
          watchlistIds={watchlistIds}
          historyItems={historyItems}
          onClose={() => setDetailTitle(null)}
          onWatchTitle={(t, ep) => {
            setDetailTitle(null);
            handleWatchTitle(t, ep);
          }}
          onToggleWatchlist={handleToggleWatchlist}
          onSelectRelated={(rel) => handleOpenDetails(rel)}
        />
      )}

      {/* HTML5 Video Player Modal */}
      {playingState && (
        <VideoPlayerModal
          title={playingState.title}
          episode={playingState.episode}
          allEpisodes={episodesBySeries[playingState.title.id] || []}
          initialProgressSeconds={activeResumeSeconds}
          onClose={() => setPlayingState(null)}
          onSaveProgress={handleSaveProgress}
          onSelectEpisode={(nextEp) =>
            setPlayingState((prev) => (prev ? { ...prev, episode: nextEp } : null))
          }
        />
      )}

      {/* Google Auth Modal */}
      {authModalOpen && <AuthModal onClose={() => setAuthModalOpen(false)} />}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <CineFlixApp />
    </ErrorBoundary>
  );
}
