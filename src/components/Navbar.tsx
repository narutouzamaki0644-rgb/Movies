import { useState } from 'react';
import { Menu, Search, ShieldCheck, User as UserIcon, X } from 'lucide-react';
import type { ActiveView, UserProfile } from '../types/cineflix';

interface NavbarProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  userProfile: UserProfile | null;
  onOpenAuth: () => void;
  onOpenAdmin: () => void;
}

const NAV_LINKS: { id: ActiveView; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'movies', label: 'Movies' },
  { id: 'series', label: 'Web Series' },
  { id: 'trending', label: 'Trending' },
  { id: 'categories', label: 'Categories' },
];

export function Navbar({
  activeView,
  onNavigate,
  searchQuery,
  onSearchChange,
  userProfile,
  onOpenAuth,
  onOpenAdmin,
}: NavbarProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full bg-[#08080a]/90 backdrop-blur-md border-b border-white/[0.06]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => {
            onNavigate('home');
            setMobileMenuOpen(false);
          }}
          className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#e50914]"
        >
          Cine<span className="text-[#e50914]">Flix</span>
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-7">
          {NAV_LINKS.map((link) => {
            const isActive = activeView === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => onNavigate(link.id)}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive ? 'text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {link.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-[#e50914]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Live Search + Account / Auth Action */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {searchOpen || searchQuery.length > 0 ? (
            <div className="flex items-center bg-[#141419] border border-white/15 rounded-lg px-2.5 py-1.5 w-44 sm:w-64 transition-all">
              <Search className="w-4 h-4 text-zinc-400 shrink-0 mr-2" aria-hidden="true" />
              <label htmlFor="cineflix-live-search" className="sr-only">
                Search movies and web series
              </label>
              <input
                id="cineflix-live-search"
                type="text"
                role="searchbox"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search titles, genres..."
                autoFocus
                className="bg-transparent text-sm text-white placeholder-zinc-500 focus:outline-none w-full"
              />
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  onSearchChange('');
                  setSearchOpen(false);
                }}
                className="text-zinc-400 hover:text-white ml-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              aria-label="Open search"
              onClick={() => setSearchOpen(true)}
              className="p-2.5 text-zinc-300 hover:text-white rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>
          )}

          {userProfile?.role === 'admin' && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer bg-[#16161d] text-zinc-200 border border-white/10 hover:bg-white/10"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#e50914]" aria-hidden="true" />
              Admin Panel
            </button>
          )}

          {userProfile ? (
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#16161d] border border-white/10 hover:border-white/25 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              {userProfile.photoURL ? (
                <img
                  src={userProfile.photoURL}
                  alt={userProfile.displayName}
                  referrerPolicy="no-referrer"
                  className="w-5 h-5 rounded-full object-cover"
                />
              ) : (
                <UserIcon className="w-4 h-4 text-zinc-300" aria-hidden="true" />
              )}
              <span className="max-w-[96px] truncate hidden sm:inline">
                {userProfile.displayName}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-4 py-2 bg-[#e50914] hover:bg-[#c80812] text-white text-xs sm:text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden p-2 text-zinc-300 hover:text-white rounded-lg hover:bg-white/5 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden border-t border-white/10 bg-[#0d0d11] px-4 py-3 flex flex-col gap-1"
        >
          {NAV_LINKS.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => {
                onNavigate(link.id);
                setMobileMenuOpen(false);
              }}
              className={`text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                activeView === link.id
                  ? 'bg-white/10 text-white'
                  : 'text-zinc-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              {link.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              onNavigate('mylist');
              setMobileMenuOpen(false);
            }}
            className="text-left px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-300 hover:bg-white/5 hover:text-white"
          >
            My List
          </button>
          {userProfile?.role === 'admin' && (
            <button
              type="button"
              onClick={() => {
                onOpenAdmin();
                setMobileMenuOpen(false);
              }}
              className="text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#e50914] hover:bg-white/5 cursor-pointer"
            >
              Admin Panel
            </button>
          )}
        </nav>
      )}
    </header>
  );
}
