import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  Eye,
  EyeOff,
  Layers,
  Sparkles,
} from 'lucide-react';
import {
  extractSvgLayers,
  LAYERED_POSTER_PRESETS,
  reorderSvgLayer,
  restyleSvgLayerColor,
  sanitizeSvgMarkup,
  svgToDataUrl,
  toggleSvgLayerVisibility,
  updateSvgLayerText,
} from '../utils/svgLayers';

interface LayeredPosterStudioProps {
  onApplyArtwork?: (dataUrl: string, target: 'poster' | 'backdrop') => void;
}

export function LayeredPosterStudio({ onApplyArtwork }: LayeredPosterStudioProps) {
  const [svgMarkup, setSvgMarkup] = useState<string>(() =>
    sanitizeSvgMarkup(LAYERED_POSTER_PRESETS[0].svg),
  );
  const [prompt, setPrompt] = useState(
    'Minimalist sci-fi cinema poster for an orbital observatory above a ringed gold planet, bold condensed title',
  );
  const [aspectRatio, setAspectRatio] = useState<'3:4' | '16:9'>('3:4');
  const [generating, setGenerating] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [selectedLayerId, setSelectedLayerId] = useState<string>('layer-typography');

  const safeSvg = useMemo(() => sanitizeSvgMarkup(svgMarkup), [svgMarkup]);
  const layers = useMemo(() => extractSvgLayers(safeSvg), [safeSvg]);
  const activeLayer =
    layers.find((l) => l.id === selectedLayerId) ?? layers[0] ?? null;

  const handleGenerateWithNanoBanana = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setApiError(null);
    try {
      const response = await fetch('/api/poster/layered', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, aspectRatio }),
      });
      const data = await response.json();
      if (!response.ok) {
        setApiError(data.error || 'Failed to generate layered SVG.');
        return;
      }
      if (typeof data.svg === 'string') {
        const cleaned = sanitizeSvgMarkup(data.svg);
        setSvgMarkup(cleaned);
        const extracted = extractSvgLayers(cleaned);
        if (extracted.length > 0) {
          setSelectedLayerId(extracted[0].id);
        }
      }
    } catch (err: unknown) {
      setApiError(
        err instanceof Error ? err.message : 'Network error calling layered SVG service.',
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleExportSvg = () => {
    const blob = new Blob([safeSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `cineflix-layered-poster-${Date.now()}.svg`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Generation Bar */}
      <form
        onSubmit={handleGenerateWithNanoBanana}
        className="bg-[#121216] border border-white/10 rounded-xl p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-white">
              Editable Layered Poster Studio
            </h3>
            <p className="text-xs text-zinc-400">
              Generate layered vector key art via Nano Banana 3 (with a paid Gemini API key in Settings → Secrets) or customize an editorial layered template below.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {LAYERED_POSTER_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  const cleaned = sanitizeSvgMarkup(preset.svg);
                  setSvgMarkup(cleaned);
                  setAspectRatio(preset.aspectRatio);
                  setApiError(null);
                  const extracted = extractSvgLayers(cleaned);
                  if (extracted.length > 0) setSelectedLayerId(extracted[0].id);
                }}
                className="px-3 py-1.5 rounded-lg bg-[#1a1a22] hover:bg-[#242430] border border-white/10 text-xs font-medium text-zinc-200 cursor-pointer"
              >
                {preset.name}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <label htmlFor="layered-poster-prompt" className="sr-only">
            Layered SVG poster prompt
          </label>
          <input
            id="layered-poster-prompt"
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe the movie poster layers and title..."
            className="flex-1 bg-[#0a0a0e] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-[#e50914]"
          />
          <select
            aria-label="Poster aspect ratio"
            value={aspectRatio}
            onChange={(e) => setAspectRatio(e.target.value as '3:4' | '16:9')}
            className="bg-[#0a0a0e] border border-white/15 rounded-lg px-3 py-2.5 text-sm text-white"
          >
            <option value="3:4">3:4 Poster</option>
            <option value="16:9">16:9 Banner</option>
          </select>
          <button
            type="submit"
            disabled={generating}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#e50914] hover:bg-[#c80812] disabled:opacity-60 text-white text-sm font-semibold rounded-lg whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            {generating ? 'Generating SVG...' : 'Generate Layered SVG'}
          </button>
        </div>

        {apiError && (
          <div className="p-3 rounded-lg bg-amber-950/50 border border-amber-500/35 text-xs text-amber-200">
            {apiError} You can still toggle layers, edit copy, restyle colors, and export any layered template below.
          </div>
        )}
      </form>

      {/* Studio Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Live Sanitized SVG Canvas */}
        <div className="lg:col-span-7 bg-[#121216] border border-white/10 rounded-xl p-5 flex flex-col items-center">
          <div className="w-full flex items-center justify-between mb-4">
            <span className="text-xs font-medium text-zinc-400">
              Live Layer Canvas (DOMPurify Sanitized)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportSvg}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-black text-xs font-semibold hover:bg-zinc-200 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Export .SVG
              </button>
              {onApplyArtwork && (
                <button
                  type="button"
                  onClick={() =>
                    onApplyArtwork(
                      svgToDataUrl(safeSvg),
                      aspectRatio === '16:9' ? 'backdrop' : 'poster',
                    )
                  }
                  className="px-3 py-1.5 rounded-lg bg-[#e50914] hover:bg-[#c80812] text-white text-xs font-semibold cursor-pointer"
                >
                  Use in Form
                </button>
              )}
            </div>
          </div>

          <div
            data-testid="layered-svg-preview"
            className="w-full max-w-[440px] rounded-lg overflow-hidden border border-white/10 bg-[#08080a] [&>svg]:w-full [&>svg]:h-auto [&>svg]:block"
            dangerouslySetInnerHTML={{ __html: safeSvg }}
          />
        </div>

        {/* Layer Stack & Inspector */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-[#121216] border border-white/10 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <Layers className="w-4 h-4 text-[#e50914]" aria-hidden="true" />
              <h4 className="text-sm font-semibold text-white">
                SVG Layers ({layers.length})
              </h4>
            </div>

            {layers.length === 0 ? (
              <p className="text-xs text-zinc-400">
                No &lt;g&gt; layers detected in this SVG.
              </p>
            ) : (
              <div className="space-y-1.5">
                {layers.map((layer, index) => {
                  const isSelected = activeLayer?.id === layer.id;
                  return (
                    <div
                      key={layer.id}
                      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border transition-colors ${
                        isSelected
                          ? 'bg-white/10 border-white/25'
                          : 'bg-[#17171e] border-white/[0.06] hover:border-white/15'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedLayerId(layer.id)}
                        className="flex-1 text-left text-xs font-medium text-white truncate cursor-pointer"
                      >
                        {layer.label}
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          aria-label={`Move ${layer.label} down`}
                          disabled={index === 0}
                          onClick={() => setSvgMarkup((prev) => reorderSvgLayer(prev, layer.id, 'up'))}
                          className="p-1 text-zinc-400 hover:text-white disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Move ${layer.label} up`}
                          disabled={index === layers.length - 1}
                          onClick={() => setSvgMarkup((prev) => reorderSvgLayer(prev, layer.id, 'down'))}
                          className="p-1 text-zinc-400 hover:text-white disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={layer.visible ? `Hide ${layer.label}` : `Show ${layer.label}`}
                          onClick={() =>
                            setSvgMarkup((prev) => toggleSvgLayerVisibility(prev, layer.id))
                          }
                          className="p-1 text-zinc-400 hover:text-white cursor-pointer"
                        >
                          {layer.visible ? (
                            <Eye className="w-3.5 h-3.5" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5 text-zinc-600" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {activeLayer && (
            <div className="bg-[#121216] border border-white/10 rounded-xl p-4 space-y-4">
              <h4 className="text-sm font-semibold text-white">
                Edit Layer: {activeLayer.label}
              </h4>

              {/* Color Controls */}
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs text-zinc-400">
                  Fill Color
                  <input
                    type="color"
                    value={activeLayer.fill?.startsWith('#') ? activeLayer.fill : '#e50914'}
                    onChange={(e) =>
                      setSvgMarkup((prev) =>
                        restyleSvgLayerColor(prev, activeLayer.id, 'fill', e.target.value),
                      )
                    }
                    className="mt-1.5 block w-full h-9 rounded bg-[#0a0a0e] border border-white/15 cursor-pointer"
                  />
                </label>

                <label className="block text-xs text-zinc-400">
                  Stroke Color
                  <input
                    type="color"
                    value={activeLayer.stroke?.startsWith('#') ? activeLayer.stroke : '#f59e0b'}
                    onChange={(e) =>
                      setSvgMarkup((prev) =>
                        restyleSvgLayerColor(prev, activeLayer.id, 'stroke', e.target.value),
                      )
                    }
                    className="mt-1.5 block w-full h-9 rounded bg-[#0a0a0e] border border-white/15 cursor-pointer"
                  />
                </label>
              </div>

              {/* Live Text Editing */}
              {activeLayer.textItems.length > 0 && (
                <div className="space-y-2.5">
                  <p className="text-xs font-medium text-zinc-300">Live Text Copy</p>
                  {activeLayer.textItems.map((txt) => (
                    <input
                      key={txt.index}
                      type="text"
                      aria-label={`Text line ${txt.index + 1}`}
                      value={txt.content}
                      onChange={(e) =>
                        setSvgMarkup((prev) =>
                          updateSvgLayerText(prev, activeLayer.id, txt.index, e.target.value),
                        )
                      }
                      className="w-full bg-[#0a0a0e] border border-white/15 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-[#e50914]"
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
