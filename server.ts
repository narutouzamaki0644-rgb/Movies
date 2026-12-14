import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ImageTask, ThinkingLevel } from '@google/genai';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function createImageBetaClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      apiVersion: 'v1beta',
      timeout: 300_000,
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'cineflix' });
  });

  // WebVTT subtitle track endpoint for HTML5 video player
  app.get('/api/subtitles/:slug.vtt', (req, res) => {
    const rawSlug = String(req.params.slug || 'cineflix').replace(/[^a-zA-Z0-9_-]/g, '');
    const titleLabel = rawSlug.replace(/-/g, ' ').toUpperCase();
    res.setHeader('Content-Type', 'text/vtt; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(`WEBVTT

00:00:00.500 --> 00:00:04.500
[Atmospheric score swells — ${titleLabel}]

00:00:05.000 --> 00:00:10.000
"Every signal leaves a trace if you know where to listen."

00:00:10.500 --> 00:00:16.000
"Check the perimeter telemetry before the relay window closes."

00:00:17.000 --> 00:00:23.000
[Distant thunder rolls across the horizon]
`);
  });

  // Nano Banana 3 Layered SVG Poster / Banner Generation (v1beta)
  app.post('/api/poster/layered', async (req, res) => {
    const { prompt, aspectRatio } = req.body ?? {};
    if (typeof prompt !== 'string' || prompt.trim().length < 4 || prompt.trim().length > 800) {
      return res.status(400).json({ error: 'Please provide a poster description between 4 and 800 characters.' });
    }

    const allowedAspectRatios = new Set(['3:4', '16:9', '1:1', '4:3', '2:3']);
    const chosenAspect = typeof aspectRatio === 'string' && allowedAspectRatios.has(aspectRatio)
      ? aspectRatio
      : '3:4';

    const imageBetaAi = createImageBetaClient();
    if (!imageBetaAi) {
      return res.status(402).json({
        error: 'A paid GEMINI_API_KEY is required in Settings > Secrets to generate new layered SVGs with Nano Banana 3.',
      });
    }

    try {
      const response = await imageBetaAi.models.generateContent({
        model: 'gemini-nano-banana-3',
        contents: {
          parts: [
            {
              text: `Create a clean, editorial movie poster composition with distinct named <g> layers (background, motif, typography, accents) and editable <text> title typography: ${prompt.trim()}`,
            },
          ],
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          imageConfig: {
            task: ImageTask.SVG_LAYERING,
            aspectRatio: chosenAspect,
          },
        },
      });

      let svgContent: string | null = null;
      let previewUrl: string | null = null;

      for (const part of response.candidates?.[0]?.content?.parts ?? []) {
        if (part.thought) continue;
        if (part.inlineData?.data) {
          const mime = part.inlineData.mimeType ?? 'image/png';
          if (mime === 'image/svg+xml') {
            svgContent = Buffer.from(part.inlineData.data, 'base64').toString('utf-8');
          } else if (mime.startsWith('image/')) {
            previewUrl = `data:${mime};base64,${part.inlineData.data}`;
          }
        }
      }

      if (!svgContent) {
        return res.status(502).json({
          error: 'Nano Banana 3 did not return an editable SVG layer payload. Try refining the prompt.',
        });
      }

      return res.json({ svg: svgContent, previewUrl });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to generate layered SVG artwork.';
      const statusCode =
        message.includes('403') || message.includes('PERMISSION_DENIED') ? 403
          : message.includes('429') || message.includes('RESOURCE_EXHAUSTED') ? 429
            : 500;
      return res.status(statusCode).json({ error: message });
    }
  });

  app.use(express.static(path.resolve(__dirname, 'public')));

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CineFlix server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CineFlix server:', err);
  process.exit(1);
});
