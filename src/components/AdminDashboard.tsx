import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Database,
  Film,
  Layers,
  LogOut,
  Menu,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  Tv,
  Upload,
  Users,
  X,
} from 'lucide-react';
import type { EpisodeItem, TitleItem, UserProfile } from '../types/cineflix';
import { GENRE_CATEGORIES } from '../types/cineflix';
import { isSafeMediaUrl, slugifyId, sortEpisodes } from '../utils/catalogLogic';
import {
  deleteEpisodeFromFirestore,
  deleteTitleFromFirestore,
  fetchAllUsersForAdmin,
  saveEpisodeInFirestore,
  saveTitleInFirestore,
  seedCatalogToFirestore,
  updateUserRoleOrStatus,
  uploadMediaToStorage,
} from '../lib/firebase';
import { LayeredPosterStudio } from './LayeredPosterStudio';

interface AdminDashboardProps {
  authReady: boolean;
  userProfile: UserProfile | null;
  titles: TitleItem[];
  episodesBySeries: Record<string, EpisodeItem[]>;
  onRefreshCatalog: () => Promise<void>;
  onRefreshSeriesEpisodes: (seriesId: string) => Promise<void>;
  onExitAdmin: () => void;
  onOpenAuth: () => void;
  onSignOut: () => Promise<void> | void;
}

type AdminTab = 'analytics' | 'catalog' | 'episodes' | 'users' | 'studio';

const ADMIN_NAV_ITEMS: { id: AdminTab; label: string; icon: typeof BarChart3 }[] = [
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'catalog', label: 'Movies & Series', icon: Film },
  { id: 'episodes', label: 'Seasons & Episodes', icon: Tv },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'studio', label: 'Layered Poster Studio', icon: Layers },
];

const EMPTY_TITLE: TitleItem = {
  id: '',
  title: '',
  type: 'movie',
  tagline: '',
  description: '',
  releaseYear: 2026,
  rating: '8.5',
  maturityRating: 'PG-13',
  duration: '2h 00m',
  genres: ['Sci-Fi'],
  posterUrl: '/src/assets/images/poster_solar_drift_1797240563144.jpg',
  backdropUrl: '/src/assets/images/hero_obsidian_horizon_1797240563012.jpg',
  videoUrl: '/media/sci_fi_preview.mp4',
  subtitleUrl: '',
  qualities: ['1080p', '720p', '480p'],
  featured: false,
  trending: true,
  recentlyAdded: true,
  recommended: true,
  viewCount: 0,
};

export function AdminDashboard({
  authReady,
  userProfile,
  titles,
  episodesBySeries,
  onRefreshCatalog,
  onRefreshSeriesEpisodes,
  onExitAdmin,
  onOpenAuth,
  onSignOut,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('analytics');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Title Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState<TitleItem>(EMPTY_TITLE);

  // Episode Form State
  const seriesList = titles.filter((t) => t.type === 'series');
  const [selectedSeriesId, setSelectedSeriesId] = useState<string>(seriesList[0]?.id || '');
  const [epForm, setEpForm] = useState<{
    id: string;
    seasonNumber: number;
    episodeNumber: number;
    title: string;
    description: string;
    durationMinutes: number;
    thumbnailUrl: string;
    videoUrl: string;
  }>({
    id: '',
    seasonNumber: 1,
    episodeNumber: 1,
    title: '',
    description: '',
    durationMinutes: 45,
    thumbnailUrl: '/src/assets/images/hero_ashes_kowloon_1797240563445.jpg',
    videoUrl: '/media/noir_preview.mp4',
  });
  const [editingEpisodeId, setEditingEpisodeId] = useState<string | null>(null);

  // Users State
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  useEffect(() => {
    if (!selectedSeriesId && seriesList.length > 0) {
      setSelectedSeriesId(seriesList[0].id);
    }
  }, [selectedSeriesId, seriesList]);

  useEffect(() => {
    if (activeTab === 'episodes' && selectedSeriesId) {
      void onRefreshSeriesEpisodes(selectedSeriesId);
    }
  }, [activeTab, selectedSeriesId, onRefreshSeriesEpisodes]);

  useEffect(() => {
    if (activeTab === 'users' && userProfile?.role === 'admin') {
      setLoadingUsers(true);
      fetchAllUsersForAdmin()
        .then(setUsers)
        .catch((err) => setErrorMessage(err instanceof Error ? err.message : 'Unable to load users.'))
        .finally(() => setLoadingUsers(false));
    }
  }, [activeTab, userProfile?.role]);

  // Standalone Access Gate when not signed in as an Admin
  if (!authReady || !userProfile || userProfile.role !== 'admin') {
    return (
      <div className="min-h-screen bg-[#08080a] text-[#f4f4f6] flex flex-col">
        <header className="h-16 border-b border-white/[0.08] bg-[#0b0b0f] px-4 sm:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap">
              Cine<span className="text-[#e50914]">Flix</span>
            </span>
            <span className="text-zinc-600" aria-hidden="true">/</span>
            <span className="font-mono text-[11px] sm:text-xs uppercase tracking-[0.16em] text-zinc-400 truncate">
              Admin<span className="hidden sm:inline"> Console</span>
            </span>
          </div>
          <button
            type="button"
            onClick={onExitAdmin}
            className="inline-flex items-center gap-2 px-3 sm:px-3.5 py-2 rounded-lg bg-[#16161d] hover:bg-white/10 border border-white/10 text-xs font-semibold text-zinc-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back<span className="hidden sm:inline"> to CineFlix</span></span>
          </button>
        </header>

        <main className="flex-1 flex items-center justify-center px-4 py-12">
          <section className="max-w-md w-full bg-[#121216] border border-white/10 rounded-2xl p-8 text-center space-y-5">
            <div className="w-12 h-12 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-center mx-auto">
              <ShieldCheck className="w-6 h-6 text-[#e50914]" aria-hidden="true" />
            </div>

            {!authReady ? (
              <>
                <h1 className="font-display text-2xl font-bold text-white">
                  Verifying Admin Session
                </h1>
                <p className="text-sm text-zinc-400">
                  Checking administrator credentials and role permissions...
                </p>
              </>
            ) : !userProfile ? (
              <>
                <h1 className="font-display text-2xl font-bold text-white">
                  Administrator Sign-In Required
                </h1>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  CineFlix Admin is a separate operations workspace protected by role-based authorization. Sign in with an administrator account to continue.
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="w-full sm:w-auto px-5 py-2.5 bg-[#e50914] hover:bg-[#c80812] text-white text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    Sign In with Google
                  </button>
                  <button
                    type="button"
                    onClick={onExitAdmin}
                    className="w-full sm:w-auto px-5 py-2.5 bg-[#1a1a22] hover:bg-white/10 border border-white/15 text-zinc-200 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    Return to Storefront
                  </button>
                </div>
              </>
            ) : (
              <>
                <h1 className="font-display text-2xl font-bold text-white">
                  Administrator Access Restricted
                </h1>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Signed in as <span className="text-zinc-200">{userProfile.email}</span> (Member). Only accounts with the Administrator role can manage catalog titles, episodes, and users.
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={onExitAdmin}
                    className="w-full sm:w-auto px-5 py-2.5 bg-[#e50914] hover:bg-[#c80812] text-white text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    Return to Storefront
                  </button>
                  <button
                    type="button"
                    onClick={() => void onSignOut()}
                    className="w-full sm:w-auto px-5 py-2.5 bg-[#1a1a22] hover:bg-white/10 border border-white/15 text-zinc-200 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    Sign Out
                  </button>
                </div>
              </>
            )}
          </section>
        </main>
      </div>
    );
  }

  const handleSeedFirestore = async () => {
    setBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const count = await seedCatalogToFirestore();
      await onRefreshCatalog();
      setStatusMessage(`Synced ${count} catalog titles and starter episodes to Firestore.`);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to seed catalog.');
    } finally {
      setBusy(false);
    }
  };

  const handleUploadAsset = async (
    file: File | undefined,
    field: 'posterUrl' | 'backdropUrl',
  ) => {
    if (!file) return;
    setBusy(true);
    setErrorMessage(null);
    try {
      const url = await uploadMediaToStorage(
        file,
        field === 'posterUrl' ? 'posters' : 'backdrops',
      );
      setFormTitle((prev) => ({ ...prev, [field]: url }));
      setStatusMessage(`Uploaded ${file.name} to Firebase Storage.`);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Storage upload failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveTitle = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    if (!formTitle.title.trim() || !formTitle.description.trim()) {
      setErrorMessage('Title and description are required.');
      return;
    }
    if (!isSafeMediaUrl(formTitle.posterUrl) || !isSafeMediaUrl(formTitle.backdropUrl)) {
      setErrorMessage('Poster and backdrop URLs must be valid http(s), asset, or data:image URLs.');
      return;
    }
    if (formTitle.videoUrl && !isSafeMediaUrl(formTitle.videoUrl)) {
      setErrorMessage('Video URL must use http:// or https://.');
      return;
    }

    const finalId = editingId || slugifyId(formTitle.title, 'title');
    setBusy(true);
    try {
      await saveTitleInFirestore({ ...formTitle, id: finalId }, !editingId);
      await onRefreshCatalog();
      setStatusMessage(editingId ? `Updated "${formTitle.title}".` : `Added "${formTitle.title}".`);
      setEditingId(null);
      setFormTitle(EMPTY_TITLE);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to save title.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteTitle = async (item: TitleItem) => {
    setBusy(true);
    setErrorMessage(null);
    try {
      await deleteTitleFromFirestore(item.id);
      await onRefreshCatalog();
      setStatusMessage(`Deleted "${item.title}".`);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to delete title.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveEpisode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSeriesId) {
      setErrorMessage('Select a web series first.');
      return;
    }
    if (!epForm.title.trim() || !isSafeMediaUrl(epForm.videoUrl)) {
      setErrorMessage('Episode title and valid licensed video URL are required.');
      return;
    }

    const epId =
      editingEpisodeId ||
      slugifyId(`${selectedSeriesId}-s${epForm.seasonNumber}-e${epForm.episodeNumber}`, 'ep');

    setBusy(true);
    setErrorMessage(null);
    try {
      await saveEpisodeInFirestore(
        {
          id: epId,
          seriesId: selectedSeriesId,
          seasonNumber: epForm.seasonNumber,
          episodeNumber: epForm.episodeNumber,
          title: epForm.title,
          description: epForm.description || 'Episode premiere.',
          durationMinutes: epForm.durationMinutes,
          thumbnailUrl: epForm.thumbnailUrl,
          videoUrl: epForm.videoUrl,
        },
        !editingEpisodeId,
      );
      await onRefreshSeriesEpisodes(selectedSeriesId);
      setStatusMessage(editingEpisodeId ? 'Episode updated.' : 'Episode added.');
      setEditingEpisodeId(null);
      setEpForm((prev) => ({ ...prev, id: '', title: '', description: '' }));
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to save episode.');
    } finally {
      setBusy(false);
    }
  };

  const totalMovies = titles.filter((t) => t.type === 'movie').length;
  const totalSeries = titles.filter((t) => t.type === 'series').length;
  const totalViews = titles.reduce((sum, t) => sum + (t.viewCount || 0), 0);
  const genreCounts = GENRE_CATEGORIES.filter((g) => g !== 'All').map((g) => ({
    genre: g,
    count: titles.filter((t) => t.genres.includes(g)).length,
  }));

  const currentSeriesEpisodes = sortEpisodes(episodesBySeries[selectedSeriesId] || []);
  const activeTabLabel = ADMIN_NAV_ITEMS.find((t) => t.id === activeTab)?.label || 'Analytics';

  const renderSidebarContent = (onAfterNav?: () => void) => (
    <>
      <div className="h-16 px-5 border-b border-white/[0.08] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap">
            Cine<span className="text-[#e50914]">Flix</span>
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-400">
            Admin
          </span>
        </div>
        {onAfterNav && (
          <button
            type="button"
            aria-label="Close admin navigation"
            onClick={onAfterNav}
            className="lg:hidden p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <nav aria-label="Admin navigation" className="flex-1 p-3 space-y-1 overflow-y-auto">
        {ADMIN_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          const countHint =
            item.id === 'catalog'
              ? titles.length
              : item.id === 'episodes'
                ? seriesList.length
                : null;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                onAfterNav?.();
              }}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#e50914] text-white'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0 truncate">
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </span>
              {countHint !== null && (
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    active ? 'text-white/90' : 'text-zinc-500'
                  }`}
                >
                  {countHint}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/[0.08] space-y-1.5 shrink-0">
        <button
          type="button"
          onClick={onExitAdmin}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg bg-[#15151b] hover:bg-white/10 border border-white/10 text-xs font-semibold text-zinc-200 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          Back to CineFlix
        </button>
        <button
          type="button"
          onClick={() => void onSignOut()}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-zinc-400 hover:text-white hover:bg-white/[0.05] cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
          Sign Out
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-[#08080a] text-[#f4f4f6] flex">
      {/* Desktop Dedicated Admin Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 border-r border-white/[0.08] bg-[#0b0b0f] flex-col sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[80vw] bg-[#0b0b0f] border-r border-white/10 flex flex-col h-full">
            {renderSidebarContent(() => setMobileSidebarOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Standalone Admin Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Contextual Top Breadcrumb Bar */}
        <header className="sticky top-0 z-30 h-16 border-b border-white/[0.08] bg-[#0a0a0e]/95 backdrop-blur-md px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open admin navigation"
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-zinc-300 hover:text-white hover:bg-white/5 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
              <span className="text-zinc-400 whitespace-nowrap hidden sm:inline">
                CineFlix Admin
              </span>
              <span className="text-zinc-600 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-display font-bold text-white truncate">
                {activeTabLabel}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              disabled={busy}
              onClick={handleSeedFirestore}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#16161d] hover:bg-[#20202a] border border-white/15 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Database className="w-3.5 h-3.5 text-[#e50914]" aria-hidden="true" />
              <span className="hidden sm:inline">Sync Starter Catalog</span>
              <span className="sm:hidden">Sync</span>
            </button>

            <div className="hidden md:flex items-center gap-2.5 pl-3 border-l border-white/10">
              <div className="text-right leading-tight">
                <p className="text-xs font-semibold text-white truncate max-w-[140px]">
                  {userProfile.displayName}
                </p>
                <p className="text-[11px] font-mono text-zinc-400">Administrator</p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-[1400px] w-full mx-auto space-y-6">
          {statusMessage && (
            <div className="p-3.5 rounded-lg bg-emerald-950/60 border border-emerald-500/40 text-xs text-emerald-200 flex items-center justify-between gap-4">
              <span>{statusMessage}</span>
              <button
                type="button"
                aria-label="Dismiss status message"
                onClick={() => setStatusMessage(null)}
                className="text-emerald-300 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          {errorMessage && (
            <div className="p-3.5 rounded-lg bg-red-950/60 border border-red-500/40 text-xs text-red-200 flex items-center justify-between gap-4">
              <span>{errorMessage}</span>
              <button
                type="button"
                aria-label="Dismiss error message"
                onClick={() => setErrorMessage(null)}
                className="text-red-300 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* TAB 1: Analytics */}
          {activeTab === 'analytics' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-[#121216] border border-white/10 rounded-xl p-5">
                  <p className="text-xs text-zinc-400">Total Movies</p>
                  <p className="font-display text-3xl font-bold text-white mt-1 tabular-nums">
                    {totalMovies}
                  </p>
                </div>
                <div className="bg-[#121216] border border-white/10 rounded-xl p-5">
                  <p className="text-xs text-zinc-400">Total Web Series</p>
                  <p className="font-display text-3xl font-bold text-white mt-1 tabular-nums">
                    {totalSeries}
                  </p>
                </div>
                <div className="bg-[#121216] border border-white/10 rounded-xl p-5">
                  <p className="text-xs text-zinc-400">Catalog Stream Views</p>
                  <p className="font-display text-3xl font-bold text-white mt-1 tabular-nums">
                    {totalViews.toLocaleString()}
                  </p>
                </div>
                <div className="bg-[#121216] border border-white/10 rounded-xl p-5">
                  <p className="text-xs text-zinc-400">Featured Premieres</p>
                  <p className="font-display text-3xl font-bold text-white mt-1 tabular-nums">
                    {titles.filter((t) => t.featured).length}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-6 bg-[#121216] border border-white/10 rounded-xl p-6">
                  <h2 className="font-display text-lg font-bold text-white mb-4">
                    Genre Distribution
                  </h2>
                  <div className="space-y-3">
                    {genreCounts.map((row) => {
                      const widthPct =
                        titles.length > 0 ? Math.round((row.count / titles.length) * 100) : 0;
                      return (
                        <div key={row.genre} className="flex items-center gap-4">
                          <span className="w-24 text-xs font-medium text-zinc-300">
                            {row.genre}
                          </span>
                          <div className="flex-1 h-2 bg-white/5 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#e50914] rounded-full"
                              style={{ width: `${widthPct}%` }}
                            />
                          </div>
                          <span className="w-10 text-right text-xs font-mono text-zinc-400 tabular-nums">
                            {row.count}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-6 bg-[#121216] border border-white/10 rounded-xl overflow-hidden">
                  <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
                    <h2 className="font-display text-lg font-bold text-white">
                      Top Performing Titles
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('catalog')}
                      className="text-xs font-semibold text-zinc-300 hover:text-white cursor-pointer"
                    >
                      Manage Catalog
                    </button>
                  </div>
                  <div className="divide-y divide-white/[0.06]">
                    {[...titles]
                      .sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0))
                      .slice(0, 6)
                      .map((item) => (
                        <div
                          key={item.id}
                          className="px-6 py-3 flex items-center justify-between gap-4 hover:bg-white/[0.02]"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-white truncate">
                              {item.title}
                            </p>
                            <p className="text-xs text-zinc-400">
                              {item.type === 'series' ? 'Web Series' : 'Movie'} · {item.releaseYear}
                            </p>
                          </div>
                          <span className="text-xs font-mono text-zinc-300 tabular-nums shrink-0">
                            {(item.viewCount || 0).toLocaleString()} views
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Movies & Series CRUD */}
          {activeTab === 'catalog' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form
                onSubmit={handleSaveTitle}
                className="lg:col-span-5 bg-[#121216] border border-white/10 rounded-xl p-5 space-y-4"
              >
                <h2 className="font-display text-lg font-bold text-white">
                  {editingId ? `Edit: ${formTitle.title}` : 'Add Movie or Web Series'}
                </h2>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-xs text-zinc-400">
                    Title Name
                    <input
                      type="text"
                      required
                      value={formTitle.title}
                      onChange={(e) => setFormTitle((p) => ({ ...p, title: e.target.value }))}
                      className="mt-1 w-full bg-[#0a0a0e] border border-white/15 rounded-lg px-3 py-2 text-sm text-white"
                    />
                  </label>

                  <label className="block text-xs text-zinc-400">
                    Format
                    <select
                      value={formTitle.type}
                      onChange={(e) =>
                        setFormTitle((p) => ({ ...p, type: e.target.value as 'movie' | 'series' }))
                      }
                      className="mt-1 w-full bg-[#0a0a0e] border border-white/15 rounded-lg px-3 py-2 text-sm text-white"
                    >
                      <option value="movie">Movie</option>
                      <option value="series">Web Series</option>
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <label className="block text-xs text-zinc-400">
                    Year
                    <input
                      type="number"
                      value={formTitle.releaseYear}
                      onChange={(e) =>
                        setFormTitle((p) => ({ ...p, releaseYear: Number(e.target.value) }))
                      }
                      className="mt-1 w-full bg-[#0a0a0e] border border-white/15 rounded-lg px-3 py-2 text-sm text-white tabular-nums"
                    />
                  </label>
                  <label className="block text-xs text-zinc-400">
                    Rating
                    <input
                      type="text"
                      value={formTitle.rating}
                      onChange={(e) => setFormTitle((p) => ({ ...p, rating: e.target.value }))}
                      className="mt-1 w-full bg-[#0a0a0e] border border-white/15 rounded-lg px-3 py-2 text-sm text-white tabular-nums"
                    />
                  </label>
                  <label className="block text-xs text-zinc-400">
                    Duration
                    <input
                      type="text"
                      value={formTitle.duration}
                      onChange={(e) => setFormTitle((p) => ({ ...p, duration: e.target.value }))}
                      className="mt-1 w-full bg-[#0a0a0e] border border-white/15 rounded-lg px-3 py-2 text-sm text-white"
                    />
                  </label>
                </div>

                <label className="block text-xs text-zinc-400">
                  Genres (comma-separated)
                  <input
                    type="text"
                    value={formTitle.genres.join(', ')}
                    onChange={(e) =>
                      setFormTitle((p) => ({
                        ...p,
                        genres: e.target.value
                          .split(',')
                          .map((g) => g.trim())
                          .filter(Boolean),
                      }))
                    }
                    className="mt-1 w-full bg-[#0a0a0e] border border-white/15 rounded-lg px-3 py-2 text-sm text-white"
                  />
                </label>

                <label className="block text-xs text-zinc-400">
                  Description
                  <textarea
                    rows={3}
                    required
                    value={formTitle.description}
                    onChange={(e) => setFormTitle((p) => ({ ...p, description: e.target.value }))}
                    className="mt-1 w-full bg-[#0a0a0e] border border-white/15 rounded-lg px-3 py-2 text-sm text-white"
                  />
                </label>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-zinc-400">Poster URL or Upload</span>
                    <label className="inline-flex items-center gap-1 text-xs text-[#e50914] cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      Upload File
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(e) => handleUploadAsset(e.target.files?.[0], 'posterUrl')}
                      />
                    </label>
                  </div>
                  <input
                    type="text"
                    required
                    value={formTitle.posterUrl}
                    onChange={(e) => setFormTitle((p) => ({ ...p, posterUrl: e.target.value }))}
                    className="w-full bg-[#0a0a0e] border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-zinc-400">Backdrop Banner URL or Upload</span>
                    <label className="inline-flex items-center gap-1 text-xs text-[#e50914] cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      Upload File
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(e) => handleUploadAsset(e.target.files?.[0], 'backdropUrl')}
                      />
                    </label>
                  </div>
                  <input
                    type="text"
                    required
                    value={formTitle.backdropUrl}
                    onChange={(e) => setFormTitle((p) => ({ ...p, backdropUrl: e.target.value }))}
                    className="w-full bg-[#0a0a0e] border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>

                <label className="block text-xs text-zinc-400">
                  Licensed Video URL (MP4 / WebM)
                  <input
                    type="url"
                    value={formTitle.videoUrl || ''}
                    onChange={(e) => setFormTitle((p) => ({ ...p, videoUrl: e.target.value }))}
                    className="mt-1 w-full bg-[#0a0a0e] border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2 text-xs text-zinc-300">
                  {[
                    { key: 'featured', label: 'Featured Slider' },
                    { key: 'trending', label: 'Trending Row' },
                    { key: 'recentlyAdded', label: 'Recently Added' },
                    { key: 'recommended', label: 'Recommended' },
                  ].map((flag) => (
                    <label key={flag.key} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(formTitle[flag.key as keyof TitleItem])}
                        onChange={(e) =>
                          setFormTitle((p) => ({ ...p, [flag.key]: e.target.checked }))
                        }
                        className="accent-[#e50914]"
                      />
                      {flag.label}
                    </label>
                  ))}
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#e50914] hover:bg-[#c80812] text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {editingId ? 'Save Changes' : 'Publish Title'}
                  </button>
                  {editingId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(null);
                        setFormTitle(EMPTY_TITLE);
                      }}
                      className="px-4 py-2.5 bg-white/10 text-white text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              {/* Catalog Table */}
              <div className="lg:col-span-7 bg-[#121216] border border-white/10 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
                  <h3 className="font-display text-base font-bold text-white">
                    Catalog Library ({titles.length})
                  </h3>
                </div>
                <div className="divide-y divide-white/[0.06] max-h-[680px] overflow-y-auto">
                  {titles.map((item) => (
                    <div
                      key={item.id}
                      className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-white/[0.02]"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">{item.title}</p>
                        <p className="text-xs text-zinc-400 tabular-nums">
                          {item.type === 'series' ? 'Web Series' : 'Movie'} · {item.releaseYear} · {item.genres.join(', ')}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          aria-label={`Edit ${item.title}`}
                          onClick={() => {
                            setEditingId(item.id);
                            setFormTitle(item);
                          }}
                          className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-zinc-200 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${item.title}`}
                          onClick={() => handleDeleteTitle(item)}
                          className="p-2 rounded-lg bg-white/5 hover:bg-red-950/60 text-zinc-300 hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Seasons & Episodes */}
          {activeTab === 'episodes' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form
                onSubmit={handleSaveEpisode}
                className="lg:col-span-5 bg-[#121216] border border-white/10 rounded-xl p-5 space-y-4"
              >
                <h2 className="font-display text-lg font-bold text-white">
                  {editingEpisodeId ? 'Edit Episode' : 'Add Episode to Series'}
                </h2>

                <label className="block text-xs text-zinc-400">
                  Web Series
                  <select
                    value={selectedSeriesId}
                    onChange={(e) => setSelectedSeriesId(e.target.value)}
                    className="mt-1 w-full bg-[#0a0a0e] border border-white/15 rounded-lg px-3 py-2 text-sm text-white"
                  >
                    {seriesList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="grid grid-cols-3 gap-3">
                  <label className="block text-xs text-zinc-400">
                    Season #
                    <input
                      type="number"
                      min={1}
                      value={epForm.seasonNumber}
                      onChange={(e) =>
                        setEpForm((p) => ({ ...p, seasonNumber: Number(e.target.value) }))
                      }
                      className="mt-1 w-full bg-[#0a0a0e] border border-white/15 rounded-lg px-3 py-2 text-sm text-white tabular-nums"
                    />
                  </label>
                  <label className="block text-xs text-zinc-400">
                    Episode #
                    <input
                      type="number"
                      min={1}
                      value={epForm.episodeNumber}
                      onChange={(e) =>
                        setEpForm((p) => ({ ...p, episodeNumber: Number(e.target.value) }))
                      }
                      className="mt-1 w-full bg-[#0a0a0e] border border-white/15 rounded-lg px-3 py-2 text-sm text-white tabular-nums"
                    />
                  </label>
                  <label className="block text-xs text-zinc-400">
                    Minutes
                    <input
                      type="number"
                      min={1}
                      value={epForm.durationMinutes}
                      onChange={(e) =>
                        setEpForm((p) => ({ ...p, durationMinutes: Number(e.target.value) }))
                      }
                      className="mt-1 w-full bg-[#0a0a0e] border border-white/15 rounded-lg px-3 py-2 text-sm text-white tabular-nums"
                    />
                  </label>
                </div>

                <label className="block text-xs text-zinc-400">
                  Episode Title
                  <input
                    type="text"
                    required
                    value={epForm.title}
                    onChange={(e) => setEpForm((p) => ({ ...p, title: e.target.value }))}
                    className="mt-1 w-full bg-[#0a0a0e] border border-white/15 rounded-lg px-3 py-2 text-sm text-white"
                  />
                </label>

                <label className="block text-xs text-zinc-400">
                  Description
                  <textarea
                    rows={3}
                    value={epForm.description}
                    onChange={(e) => setEpForm((p) => ({ ...p, description: e.target.value }))}
                    className="mt-1 w-full bg-[#0a0a0e] border border-white/15 rounded-lg px-3 py-2 text-sm text-white"
                  />
                </label>

                <label className="block text-xs text-zinc-400">
                  Thumbnail URL
                  <input
                    type="text"
                    required
                    value={epForm.thumbnailUrl}
                    onChange={(e) => setEpForm((p) => ({ ...p, thumbnailUrl: e.target.value }))}
                    className="mt-1 w-full bg-[#0a0a0e] border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </label>

                <label className="block text-xs text-zinc-400">
                  Licensed Video URL
                  <input
                    type="url"
                    required
                    value={epForm.videoUrl}
                    onChange={(e) => setEpForm((p) => ({ ...p, videoUrl: e.target.value }))}
                    className="mt-1 w-full bg-[#0a0a0e] border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-5 py-2.5 bg-[#e50914] hover:bg-[#c80812] text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    {editingEpisodeId ? 'Save Episode' : 'Add Episode'}
                  </button>
                  {editingEpisodeId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingEpisodeId(null);
                        setEpForm((prev) => ({ ...prev, id: '', title: '', description: '' }));
                      }}
                      className="px-4 py-2.5 bg-white/10 text-white text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              <div className="lg:col-span-7 bg-[#121216] border border-white/10 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-white/10">
                  <h3 className="font-display text-base font-bold text-white">
                    Episodes ({currentSeriesEpisodes.length})
                  </h3>
                </div>
                <div className="divide-y divide-white/[0.06]">
                  {currentSeriesEpisodes.length === 0 ? (
                    <p className="p-5 text-sm text-zinc-400">No episodes for this series yet.</p>
                  ) : (
                    currentSeriesEpisodes.map((ep) => (
                      <div
                        key={ep.id}
                        className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-white/[0.02]"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white truncate">
                            S{ep.seasonNumber} E{ep.episodeNumber} · {ep.title}
                          </p>
                          <p className="text-xs text-zinc-400 truncate">
                            {ep.durationMinutes} min · {ep.description}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            aria-label={`Edit episode ${ep.title}`}
                            onClick={() => {
                              setEditingEpisodeId(ep.id);
                              setEpForm({
                                id: ep.id,
                                seasonNumber: ep.seasonNumber,
                                episodeNumber: ep.episodeNumber,
                                title: ep.title,
                                description: ep.description,
                                durationMinutes: ep.durationMinutes,
                                thumbnailUrl: ep.thumbnailUrl,
                                videoUrl: ep.videoUrl,
                              });
                            }}
                            className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-zinc-200 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete episode ${ep.title}`}
                            onClick={async () => {
                              await deleteEpisodeFromFirestore(selectedSeriesId, ep.id);
                              await onRefreshSeriesEpisodes(selectedSeriesId);
                            }}
                            className="p-2 rounded-lg bg-white/5 hover:bg-red-950/60 text-zinc-300 hover:text-red-400 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: User Management */}
          {activeTab === 'users' && (
            <div className="bg-[#121216] border border-white/10 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-white/10">
                <h2 className="font-display text-lg font-bold text-white">
                  Registered Users ({users.length})
                </h2>
              </div>
              {loadingUsers ? (
                <p className="p-6 text-sm text-zinc-400">Loading users...</p>
              ) : users.length === 0 ? (
                <p className="p-6 text-sm text-zinc-400">No user accounts stored in Firestore yet.</p>
              ) : (
                <div className="divide-y divide-white/[0.06]">
                  {users.map((u) => (
                    <div
                      key={u.uid}
                      className="px-5 py-4 flex flex-wrap items-center justify-between gap-4 hover:bg-white/[0.02]"
                    >
                      <div>
                        <p className="text-sm font-semibold text-white">{u.displayName}</p>
                        <p className="text-xs text-zinc-400">
                          {u.email} · Role: {u.role} · Status: {u.status}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            const nextRole = u.role === 'admin' ? 'user' : 'admin';
                            await updateUserRoleOrStatus(u, { role: nextRole });
                            setUsers((prev) =>
                              prev.map((x) => (x.uid === u.uid ? { ...x, role: nextRole } : x)),
                            );
                          }}
                          className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white cursor-pointer"
                        >
                          {u.role === 'admin' ? 'Demote to User' : 'Promote to Admin'}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const nextStatus = u.status === 'active' ? 'suspended' : 'active';
                            await updateUserRoleOrStatus(u, { status: nextStatus });
                            setUsers((prev) =>
                              prev.map((x) => (x.uid === u.uid ? { ...x, status: nextStatus } : x)),
                            );
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#1c1c24] border border-white/15 text-xs font-semibold text-zinc-200 cursor-pointer"
                        >
                          {u.status === 'active' ? 'Suspend' : 'Activate'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: Editable Layered Poster Studio */}
          {activeTab === 'studio' && (
            <LayeredPosterStudio
              onApplyArtwork={(dataUrl, target) => {
                setFormTitle((prev) => ({
                  ...prev,
                  [target === 'poster' ? 'posterUrl' : 'backdropUrl']: dataUrl,
                }));
                setActiveTab('catalog');
                setStatusMessage(
                  `Applied custom layered SVG as ${target === 'poster' ? 'Poster' : 'Backdrop'} in the Catalog form.`,
                );
              }}
            />
          )}
        </main>
      </div>
    </div>
  );
}
