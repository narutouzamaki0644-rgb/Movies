import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Captions,
  Link2,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { EpisodeItem, TitleItem } from '../types/cineflix';
import { formatPlayerTime, getNextEpisode, getResumeTimestamp, isSafeMediaUrl } from '../utils/catalogLogic';

interface VideoPlayerModalProps {
  title: TitleItem;
  episode?: EpisodeItem;
  allEpisodes: EpisodeItem[];
  initialProgressSeconds: number;
  onClose: () => void;
  onSaveProgress: (
    title: TitleItem,
    episode: EpisodeItem | undefined,
    progressSeconds: number,
    durationSeconds: number,
    completed: boolean,
  ) => void;
  onSelectEpisode: (episode: EpisodeItem) => void;
}

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2];

export function VideoPlayerModal({
  title,
  episode,
  allEpisodes,
  initialProgressSeconds,
  onClose,
  onSaveProgress,
  onSelectEpisode,
}: VideoPlayerModalProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastSavedRef = useRef<number>(0);

  const defaultSrc =
    episode?.videoUrl ||
    title.videoUrl ||
    '/media/sci_fi_preview.mp4';

  const [videoSrc, setVideoSrc] = useState(defaultSrc);
  const [customUrlInput, setCustomUrlInput] = useState('');
  const [showUrlDrawer, setShowUrlDrawer] = useState(false);
  const [urlError, setUrlError] = useState('');

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [muted, setMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [quality, setQuality] = useState((title.qualities && title.qualities[0]) || '1080p');
  const [subtitlesOn, setSubtitlesOn] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [resumedFrom, setResumedFrom] = useState<number>(0);

  const nextEpisode = episode ? getNextEpisode(allEpisodes, episode.id) : null;
  const subtitleUrl = episode?.subtitleUrl || title.subtitleUrl || `/api/subtitles/${title.id}.vtt`;
  const qualities = title.qualities && title.qualities.length > 0 ? title.qualities : ['1080p', '720p', '480p'];

  useEffect(() => {
    setVideoSrc(defaultSrc);
    setMediaError(null);
    lastSavedRef.current = 0;
  }, [defaultSrc, episode?.id, title.id]);

  const flushProgress = useCallback(
    (force = false, completedOverride = false) => {
      const video = videoRef.current;
      if (!video) return;
      const now = Date.now();
      if (!force && now - lastSavedRef.current < 8000) return;
      lastSavedRef.current = now;
      const cur = video.currentTime || 0;
      const dur = video.duration || (episode ? episode.durationMinutes * 60 : 600);
      const completed = completedOverride || (dur > 10 && cur >= dur * 0.95);
      onSaveProgress(title, episode, cur, dur, completed);
    },
    [episode, onSaveProgress, title],
  );

  const handleLoadedMetadata = () => {
    const video = videoRef.current;
    if (!video) return;
    const dur = Number.isFinite(video.duration) ? video.duration : 0;
    setDuration(dur);
    const resumeAt = getResumeTimestamp(initialProgressSeconds, dur);
    if (resumeAt > 0 && resumeAt < dur) {
      video.currentTime = resumeAt;
      setCurrentTime(resumeAt);
      setResumedFrom(resumeAt);
    }
    video.volume = volume;
    video.muted = muted;
    video.playbackRate = playbackRate;
    // Configure subtitle track mode
    const tracks = video.textTracks;
    if (tracks && tracks.length > 0) {
      tracks[0].mode = subtitlesOn ? 'showing' : 'hidden';
    }
    video.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const tracks = video.textTracks;
    if (tracks && tracks.length > 0) {
      tracks[0].mode = subtitlesOn ? 'showing' : 'hidden';
    }
  }, [subtitlesOn]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      video.pause();
      setIsPlaying(false);
      flushProgress(true);
    }
  };

  const seekBy = (delta: number) => {
    const video = videoRef.current;
    if (!video) return;
    const target = Math.max(0, Math.min(duration || 0, video.currentTime + delta));
    video.currentTime = target;
    setCurrentTime(target);
  };

  const handleScrub = (val: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = val;
    setCurrentTime(val);
  };

  const handleVolumeChange = (nextVol: number) => {
    const video = videoRef.current;
    setVolume(nextVol);
    setMuted(nextVol === 0);
    if (video) {
      video.volume = nextVol;
      video.muted = nextVol === 0;
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    const next = !muted;
    setMuted(next);
    if (video) {
      video.muted = next;
    }
  };

  const handleSpeedChange = (rate: number) => {
    setPlaybackRate(rate);
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
  };

  const handleQualityChange = (nextQuality: string) => {
    const video = videoRef.current;
    const savedTime = video?.currentTime ?? 0;
    const wasPlaying = video ? !video.paused : false;
    setQuality(nextQuality);
    if (video && savedTime > 0) {
      video.currentTime = savedTime;
      if (wasPlaying) {
        video.play().catch(() => {});
      }
    }
  };

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      await el.requestFullscreen?.().catch(() => {});
    } else {
      await document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleLoadCustomUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSafeMediaUrl(customUrlInput)) {
      setUrlError('Enter a valid http(s) licensed video URL.');
      return;
    }
    setUrlError('');
    setMediaError(null);
    setVideoSrc(customUrlInput.trim());
    setShowUrlDrawer(false);
  };

  const handleClose = () => {
    flushProgress(true);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Playing ${title.title}`}
      className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-2 sm:p-4"
    >
      <div
        ref={containerRef}
        className="relative w-full max-w-5xl max-h-[92vh] bg-[#09090c] rounded-xl sm:rounded-2xl overflow-hidden border border-white/10 shadow-2xl flex flex-col"
      >
        {/* Top HUD */}
        <div className="shrink-0 flex items-center justify-between gap-4 px-4 sm:px-6 py-3 bg-[#0f0f14] border-b border-white/10">
          <div className="min-w-0">
            <h2 className="font-display text-base sm:text-lg font-bold text-white truncate">
              {title.title}
              {episode ? ` — S${episode.seasonNumber} E${episode.episodeNumber}: ${episode.title}` : ''}
            </h2>
            <p className="text-xs text-zinc-400 tabular-nums">
              {quality} · {playbackRate}x speed
              {resumedFrom > 0 ? ` · Resumed from ${formatPlayerTime(resumedFrom)}` : ''}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowUrlDrawer((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-zinc-200 cursor-pointer"
            >
              <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Source URL</span>
            </button>

            {nextEpisode && (
              <button
                type="button"
                onClick={() => {
                  flushProgress(true, true);
                  onSelectEpisode(nextEpisode);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#e50914] hover:bg-[#c80812] text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
                Next Episode
              </button>
            )}

            <button
              type="button"
              aria-label="Close video player"
              onClick={handleClose}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Optional Licensed Video Source Loader */}
        {showUrlDrawer && (
          <form
            onSubmit={handleLoadCustomUrl}
            className="shrink-0 px-4 sm:px-6 py-3 bg-[#15151c] border-b border-white/10 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
          >
            <label htmlFor="custom-video-url" className="sr-only">
              Licensed video source URL
            </label>
            <input
              id="custom-video-url"
              type="url"
              value={customUrlInput}
              onChange={(e) => setCustomUrlInput(e.target.value)}
              placeholder="Paste a legally licensed MP4 or WebM video URL..."
              className="flex-1 bg-[#0b0b0f] border border-white/15 rounded-lg px-3 py-2 text-xs sm:text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-[#e50914]"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-white text-black text-xs font-semibold rounded-lg hover:bg-zinc-200 whitespace-nowrap cursor-pointer"
            >
              Load Stream
            </button>
            {urlError && <span className="text-xs text-red-400">{urlError}</span>}
          </form>
        )}

        {/* Video Viewport */}
        <div className="relative flex-1 min-h-[240px] bg-black w-full flex items-center justify-center overflow-hidden">
          <video
            ref={videoRef}
            src={videoSrc}
            poster={episode?.thumbnailUrl || title.backdropUrl || undefined}
            crossOrigin="anonymous"
            playsInline
            onClick={togglePlay}
            onLoadedMetadata={handleLoadedMetadata}
            onTimeUpdate={() => {
              const t = videoRef.current?.currentTime ?? 0;
              setCurrentTime(t);
              flushProgress(false);
            }}
            onEnded={() => {
              setIsPlaying(false);
              flushProgress(true, true);
            }}
            onError={() =>
              setMediaError('Unable to stream this source right now. Load another licensed MP4/WebM URL above.')
            }
            className="w-full h-full max-h-[65vh] object-contain cursor-pointer"
          >
            <track
              kind="subtitles"
              src={subtitleUrl}
              srcLang="en"
              label="English"
              default={subtitlesOn}
            />
          </video>

          {mediaError && (
            <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center p-6 text-center">
              <p className="text-sm text-zinc-200 max-w-md mb-4">{mediaError}</p>
              <button
                type="button"
                onClick={() => setShowUrlDrawer(true)}
                className="px-4 py-2 bg-[#e50914] text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                Provide Video Source URL
              </button>
            </div>
          )}
        </div>

        {/* Custom Playback Control Bar */}
        <div className="shrink-0 bg-[#0f0f14] border-t border-white/10 px-4 sm:px-6 py-3 space-y-2.5">
          {/* Seek Slider */}
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-zinc-400 w-12 tabular-nums">
              {formatPlayerTime(currentTime)}
            </span>
            <label htmlFor="player-seek" className="sr-only">
              Seek video position
            </label>
            <input
              id="player-seek"
              type="range"
              min={0}
              max={duration || 100}
              step={0.5}
              value={Math.min(currentTime, duration || 100)}
              onChange={(e) => handleScrub(Number(e.target.value))}
              className="flex-1 accent-[#e50914] cursor-pointer h-1.5"
            />
            <span className="text-xs font-mono text-zinc-400 w-12 text-right tabular-nums">
              {formatPlayerTime(duration)}
            </span>
          </div>

          {/* Controls Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label={isPlaying ? 'Pause' : 'Play'}
                onClick={togglePlay}
                className="p-2 rounded-lg bg-[#e50914] hover:bg-[#c80812] text-white cursor-pointer"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
              </button>

              <button
                type="button"
                aria-label="Rewind 10 seconds"
                onClick={() => seekBy(-10)}
                className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-zinc-200 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <button
                type="button"
                aria-label="Forward 10 seconds"
                onClick={() => seekBy(10)}
                className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-zinc-200 cursor-pointer"
              >
                <RotateCw className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-1.5 ml-2">
                <button
                  type="button"
                  aria-label={muted ? 'Unmute' : 'Mute'}
                  onClick={toggleMute}
                  className="p-2 rounded-lg hover:bg-white/10 text-zinc-200 cursor-pointer"
                >
                  {muted || volume === 0 ? (
                    <VolumeX className="w-4 h-4 text-zinc-400" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                </button>
                <label htmlFor="player-volume" className="sr-only">
                  Volume
                </label>
                <input
                  id="player-volume"
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={muted ? 0 : volume}
                  onChange={(e) => handleVolumeChange(Number(e.target.value))}
                  className="w-20 accent-white cursor-pointer hidden sm:block"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="player-speed" className="sr-only">
                Playback speed
              </label>
              <select
                id="player-speed"
                value={playbackRate}
                onChange={(e) => handleSpeedChange(Number(e.target.value))}
                className="bg-[#181820] border border-white/15 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white cursor-pointer"
              >
                {SPEED_OPTIONS.map((rate) => (
                  <option key={rate} value={rate}>
                    {rate}x
                  </option>
                ))}
              </select>

              <label htmlFor="player-quality" className="sr-only">
                Video quality
              </label>
              <select
                id="player-quality"
                value={quality}
                onChange={(e) => handleQualityChange(e.target.value)}
                className="bg-[#181820] border border-white/15 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white cursor-pointer"
              >
                {qualities.map((q) => (
                  <option key={q} value={q}>
                    {q}
                  </option>
                ))}
              </select>

              <button
                type="button"
                aria-label={subtitlesOn ? 'Disable subtitles' : 'Enable subtitles'}
                aria-pressed={subtitlesOn}
                onClick={() => setSubtitlesOn((prev) => !prev)}
                className={`p-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                  subtitlesOn
                    ? 'bg-white text-black border-white'
                    : 'bg-[#181820] text-zinc-300 border-white/15 hover:text-white'
                }`}
              >
                <Captions className="w-4 h-4" />
              </button>

              <button
                type="button"
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                onClick={toggleFullscreen}
                className="p-2 rounded-lg bg-[#181820] border border-white/15 text-zinc-200 hover:text-white cursor-pointer"
              >
                {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
