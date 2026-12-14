import { useState } from 'react';
import { Film } from 'lucide-react';
import type { TitleItem } from '../types/cineflix';

interface TitleArtworkProps {
  title: TitleItem;
  variant: 'poster' | 'backdrop';
  className?: string;
  imageUrlOverride?: string;
}

export function TitleArtwork({
  title,
  variant,
  className = '',
  imageUrlOverride,
}: TitleArtworkProps) {
  const [failed, setFailed] = useState(false);
  const src = imageUrlOverride || (variant === 'poster' ? title.posterUrl : title.backdropUrl);
  const accent = title.artworkTheme?.accent || '#E50914';
  const secondary = title.artworkTheme?.secondary || '#18181f';
  const motif = title.artworkTheme?.motif || 'orbit';

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={`${title.title} ${variant === 'poster' ? 'poster' : 'backdrop'}`}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  // Intentional bespoke editorial SVG/CSS key-art fallback for secondary catalog items
  return (
    <div
      className={`relative w-full h-full overflow-hidden flex flex-col justify-between p-4 select-none ${className}`}
      style={{
        background: `radial-gradient(circle at 75% 22%, ${accent}38 0%, ${secondary} 58%, #09090c 100%)`,
      }}
      aria-label={`${title.title} artwork`}
    >
      <svg
        viewBox={variant === 'poster' ? '0 0 300 400' : '0 0 640 360'}
        className="absolute inset-0 w-full h-full opacity-55 pointer-events-none"
        aria-hidden="true"
      >
        {motif === 'orbit' && (
          <>
            <circle cx="150" cy="150" r="88" fill="none" stroke={accent} strokeWidth="1.5" opacity="0.6" />
            <ellipse cx="150" cy="150" rx="132" ry="38" fill="none" stroke="#ffffff" strokeWidth="1" opacity="0.25" />
          </>
        )}
        {motif === 'grid' && (
          <>
            <rect x="36" y="42" width="228" height="228" fill="none" stroke={accent} strokeWidth="1.2" opacity="0.45" />
            <line x1="36" y1="156" x2="264" y2="156" stroke="#ffffff" strokeWidth="1" opacity="0.2" />
            <line x1="150" y1="42" x2="150" y2="270" stroke="#ffffff" strokeWidth="1" opacity="0.2" />
          </>
        )}
        {motif === 'wave' && (
          <>
            <path d="M0 210 Q 90 150 180 210 T 360 210" fill="none" stroke={accent} strokeWidth="2" opacity="0.65" />
            <path d="M0 240 Q 90 180 180 240 T 360 240" fill="none" stroke="#ffffff" strokeWidth="1" opacity="0.25" />
          </>
        )}
        {(motif === 'monolith' || motif === 'noir' || motif === 'horizon') && (
          <>
            <rect x="115" y="48" width="70" height="200" fill={accent} opacity="0.22" />
            <line x1="24" y1="248" x2="276" y2="248" stroke="#ffffff" strokeWidth="1" opacity="0.3" />
          </>
        )}
      </svg>

      <div className="relative z-10 flex items-center justify-between text-[11px] font-mono text-zinc-300/80">
        <span>{title.releaseYear}</span>
        <Film className="w-3.5 h-3.5 opacity-60" aria-hidden="true" />
      </div>

      <div className="relative z-10 mt-auto">
        <p className="text-[11px] font-medium text-zinc-300/80 mb-1">
          {title.type === 'series' ? 'Original Series' : 'Feature Film'}
        </p>
        <p className="font-display text-lg font-bold leading-tight text-white line-clamp-2">
          {title.title}
        </p>
      </div>
    </div>
  );
}
