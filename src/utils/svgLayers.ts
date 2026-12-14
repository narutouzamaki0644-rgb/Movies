import DOMPurify from 'dompurify';
import type { SvgLayerInfo } from '../types/cineflix';

export interface LayeredPosterPreset {
  id: string;
  name: string;
  aspectRatio: '3:4' | '16:9';
  svg: string;
}

export const LAYERED_POSTER_PRESETS: LayeredPosterPreset[] = [
  {
    id: 'preset-obsidian',
    name: 'Obsidian Orbit (3:4 Poster)',
    aspectRatio: '3:4',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800" width="600" height="800">
  <g id="layer-backdrop" data-layer-name="Deep Space Backdrop">
    <rect width="600" height="800" fill="#09090d"/>
    <circle cx="300" cy="340" r="240" fill="#181822"/>
  </g>
  <g id="layer-planet" data-layer-name="Ringed Exoplanet">
    <circle cx="300" cy="340" r="150" fill="#d97706" opacity="0.88"/>
    <ellipse cx="300" cy="345" rx="255" ry="48" fill="none" stroke="#f59e0b" stroke-width="10" opacity="0.7"/>
  </g>
  <g id="layer-frame" data-layer-name="Editorial Frame">
    <rect x="32" y="32" width="536" height="736" fill="none" stroke="#272730" stroke-width="2"/>
  </g>
  <g id="layer-typography" data-layer-name="Title Typography">
    <text x="56" y="650" fill="#f4f4f6" font-family="sans-serif" font-size="48" font-weight="700">OBSIDIAN HORIZON</text>
    <text x="56" y="694" fill="#a1a1aa" font-family="sans-serif" font-size="20">TWELVE LIGHT-YEARS FROM HOME</text>
    <text x="56" y="736" fill="#e50914" font-family="sans-serif" font-size="16" font-weight="700">CINEFLIX ORIGINAL FILM · 2026</text>
  </g>
</svg>`,
  },
  {
    id: 'preset-kowloon',
    name: 'Kowloon Noir (3:4 Poster)',
    aspectRatio: '3:4',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800" width="600" height="800">
  <g id="layer-sky" data-layer-name="Midnight Rain Sky">
    <rect width="600" height="800" fill="#070a0f"/>
    <rect x="0" y="520" width="600" height="280" fill="#111622"/>
  </g>
  <g id="layer-skyline" data-layer-name="Tower Silhouettes">
    <rect x="50" y="130" width="110" height="440" fill="#161b26"/>
    <rect x="190" y="80" width="140" height="490" fill="#1d2433"/>
    <rect x="360" y="160" width="160" height="410" fill="#141923"/>
    <rect x="235" y="150" width="52" height="12" fill="#f59e0b"/>
    <rect x="400" y="230" width="76" height="12" fill="#e50914"/>
  </g>
  <g id="layer-typography" data-layer-name="Series Title">
    <text x="56" y="645" fill="#f8fafc" font-family="sans-serif" font-size="44" font-weight="700">ASHES OF KOWLOON</text>
    <text x="56" y="688" fill="#94a3b8" font-family="sans-serif" font-size="19">SEASON ONE &amp; TWO NOW STREAMING</text>
    <text x="56" y="732" fill="#f59e0b" font-family="sans-serif" font-size="16" font-weight="700">CINEFLIX ORIGINAL SERIES</text>
  </g>
</svg>`,
  },
  {
    id: 'preset-banner',
    name: 'Premiere Spotlight (16:9 Banner)',
    aspectRatio: '16:9',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720">
  <g id="layer-canvas" data-layer-name="Theater Backdrop">
    <rect width="1280" height="720" fill="#09090c"/>
    <circle cx="930" cy="340" r="260" fill="#7f1d1d" opacity="0.45"/>
  </g>
  <g id="layer-geometry" data-layer-name="Anamorphic Beams">
    <rect x="740" y="180" width="420" height="4" fill="#e50914"/>
    <rect x="740" y="340" width="340" height="2" fill="#f59e0b" opacity="0.8"/>
    <circle cx="930" cy="340" r="140" fill="none" stroke="#e4e4e7" stroke-width="3" opacity="0.6"/>
  </g>
  <g id="layer-copy" data-layer-name="Headline Copy">
    <text x="88" y="280" fill="#e50914" font-family="sans-serif" font-size="22" font-weight="700">CINEFLIX PREMIERE</text>
    <text x="88" y="360" fill="#ffffff" font-family="sans-serif" font-size="68" font-weight="700">THE VELVET CIPHER</text>
    <text x="88" y="420" fill="#a1a1aa" font-family="sans-serif" font-size="26">DIRECTED BY CLARA VOS · 4K HDR</text>
  </g>
</svg>`,
  },
];

/**
 * Sanitizes an SVG string strictly using DOMPurify's SVG profile.
 */
export function sanitizeSvgMarkup(rawSvg: string): string {
  if (typeof window === 'undefined') {
    // Pure fallback guard when imported in Node unit tests
    return rawSvg.replace(/<script[\s\S]*?<\/script>/gi, '').trim();
  }
  return DOMPurify.sanitize(rawSvg, {
    USE_PROFILES: { svg: true, svgFilters: true },
    ADD_ATTR: ['data-layer-name', 'data-layer-hidden', 'viewBox', 'preserveAspectRatio'],
  });
}

/**
 * Parses an SVG string into a DOM Document (browser) and extracts editable <g> layer metadata.
 */
export function extractSvgLayers(svgMarkup: string): SvgLayerInfo[] {
  if (typeof DOMParser === 'undefined') return [];
  const doc = new DOMParser().parseFromString(svgMarkup, 'image/svg+xml');
  const svgEl = doc.querySelector('svg');
  if (!svgEl) return [];

  const groups = Array.from(svgEl.children).filter((el) => el.tagName.toLowerCase() === 'g');
  return groups.map((group, idx) => {
    const id = group.getAttribute('id') || `layer-${idx + 1}`;
    const label = group.getAttribute('data-layer-name') || id.replace(/[-_]/g, ' ');
    const hidden = group.getAttribute('display') === 'none' || group.getAttribute('data-layer-hidden') === 'true';

    const shapeEl = group.querySelector('rect, circle, ellipse, path, polygon, text');
    const fill = shapeEl?.getAttribute('fill') ?? undefined;
    const stroke = shapeEl?.getAttribute('stroke') ?? undefined;

    const texts = Array.from(group.querySelectorAll('text')).map((t, tIdx) => ({
      index: tIdx,
      content: t.textContent ?? '',
    }));

    return {
      id,
      label,
      visible: !hidden,
      fill: fill && fill !== 'none' ? fill : undefined,
      stroke: stroke && stroke !== 'none' ? stroke : undefined,
      textItems: texts,
    };
  });
}

function mutateSvgDoc(svgMarkup: string, mutator: (svgEl: SVGSVGElement) => void): string {
  if (typeof DOMParser === 'undefined' || typeof XMLSerializer === 'undefined') {
    return svgMarkup;
  }
  const clean = sanitizeSvgMarkup(svgMarkup);
  const doc = new DOMParser().parseFromString(clean, 'image/svg+xml');
  const svgEl = doc.querySelector('svg');
  if (!svgEl) return clean;
  mutator(svgEl);
  const serialized = new XMLSerializer().serializeToString(svgEl);
  return sanitizeSvgMarkup(serialized);
}

function findLayerGroup(svgEl: SVGSVGElement, layerId: string): Element | null {
  const groups = Array.from(svgEl.children).filter((el) => el.tagName.toLowerCase() === 'g');
  return (
    groups.find((g, idx) => (g.getAttribute('id') || `layer-${idx + 1}`) === layerId) ?? null
  );
}

export function toggleSvgLayerVisibility(svgMarkup: string, layerId: string): string {
  return mutateSvgDoc(svgMarkup, (svgEl) => {
    const group = findLayerGroup(svgEl, layerId);
    if (!group) return;
    const currentlyHidden = group.getAttribute('display') === 'none';
    if (currentlyHidden) {
      group.removeAttribute('display');
      group.removeAttribute('data-layer-hidden');
    } else {
      group.setAttribute('display', 'none');
      group.setAttribute('data-layer-hidden', 'true');
    }
  });
}

export function reorderSvgLayer(svgMarkup: string, layerId: string, direction: 'up' | 'down'): string {
  return mutateSvgDoc(svgMarkup, (svgEl) => {
    const groups = Array.from(svgEl.children).filter((el) => el.tagName.toLowerCase() === 'g');
    const idx = groups.findIndex((g, i) => (g.getAttribute('id') || `layer-${i + 1}`) === layerId);
    if (idx === -1) return;
    if (direction === 'up' && idx > 0) {
      svgEl.insertBefore(groups[idx], groups[idx - 1]);
    } else if (direction === 'down' && idx < groups.length - 1) {
      svgEl.insertBefore(groups[idx + 1], groups[idx]);
    }
  });
}

export function updateSvgLayerText(
  svgMarkup: string,
  layerId: string,
  textIndex: number,
  newValue: string,
): string {
  return mutateSvgDoc(svgMarkup, (svgEl) => {
    const group = findLayerGroup(svgEl, layerId);
    if (!group) return;
    const textEls = Array.from(group.querySelectorAll('text'));
    if (textEls[textIndex]) {
      textEls[textIndex].textContent = newValue;
    }
  });
}

export function restyleSvgLayerColor(
  svgMarkup: string,
  layerId: string,
  property: 'fill' | 'stroke',
  color: string,
): string {
  return mutateSvgDoc(svgMarkup, (svgEl) => {
    const group = findLayerGroup(svgEl, layerId);
    if (!group) return;
    const targets = Array.from(group.querySelectorAll('rect, circle, ellipse, path, polygon, text'));
    for (const el of targets) {
      const current = el.getAttribute(property);
      if (property === 'fill' && current !== 'none') {
        el.setAttribute('fill', color);
      } else if (property === 'stroke' && current && current !== 'none') {
        el.setAttribute('stroke', color);
      }
    }
  });
}

export function svgToDataUrl(svgMarkup: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;
}
