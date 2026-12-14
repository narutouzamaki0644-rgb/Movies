import { useState } from 'react';
import { X } from 'lucide-react';
import { signInWithGoogle } from '../lib/firebase';

interface AuthModalProps {
  onClose: () => void;
}

export function AuthModal({ onClose }: AuthModalProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleAuth = async () => {
    setLoading(true);
    setError(null);
    try {
      await signInWithGoogle();
      onClose();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to sign in with Google.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sign in or create CineFlix account"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="relative w-full max-w-md bg-[#121216] border border-white/10 rounded-2xl p-6 sm:p-8 shadow-2xl">
        <button
          type="button"
          aria-label="Close authentication dialog"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 bg-[#1a1a22] p-1 rounded-lg mb-6 w-fit">
          <button
            type="button"
            onClick={() => setMode('signin')}
            className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'signin' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => setMode('signup')}
            className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'signup' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Sign Up
          </button>
        </div>

        <h2 className="font-display text-2xl font-bold text-white mb-2">
          {mode === 'signin' ? 'Welcome back to CineFlix' : 'Create your CineFlix profile'}
        </h2>
        <p className="text-sm text-zinc-400 leading-relaxed mb-6">
          {mode === 'signin'
            ? 'Sign in with your Google account to sync your Watchlist, Continue Watching progress, and Watch History across devices.'
            : 'Start streaming with Google Sign-In to save movies, track series episodes, and resume playback anywhere.'}
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-950/60 border border-red-500/40 text-xs text-red-200">
            {error}
          </div>
        )}

        <button
          type="button"
          disabled={loading}
          onClick={handleGoogleAuth}
          className="w-full py-3 px-4 bg-[#e50914] hover:bg-[#c80812] disabled:opacity-60 text-white text-sm font-semibold rounded-lg flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
        >
          <span>{loading ? 'Connecting to Google...' : mode === 'signin' ? 'Continue with Google' : 'Sign up with Google'}</span>
        </button>
      </div>
    </div>
  );
}
