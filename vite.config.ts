import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import type { IncomingMessage, ServerResponse } from 'http';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';
import { synthesizeVietnameseAudio } from './ttsEngine';

function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? (JSON.parse(raw) as Record<string, unknown>) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function edgeTtsViteMiddleware(): Plugin {
  const handleTts = async (
    req: IncomingMessage,
    res: ServerResponse,
    next: () => void
  ) => {
    if (req.url !== '/api/tts' || req.method !== 'POST') {
      return next();
    }

    try {
      const body = await readJsonBody(req);
      const rawText = typeof body.text === 'string' ? body.text.trim() : '';
      const rawVoice = typeof body.voice === 'string' ? body.voice : 'female';

      if (!rawText) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: 'Thiếu nội dung cần đọc.' }));
        return;
      }
      if (rawText.length > 600) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: 'Nội dung đọc quá dài (tối đa 600 ký tự).' }));
        return;
      }

      const audioBuffer = await synthesizeVietnameseAudio(rawText, rawVoice);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Cache-Control', 'private, max-age=3600');
      res.end(audioBuffer);
    } catch (err) {
      console.error('Vite Edge TTS error:', err instanceof Error ? err.message : err);
      res.statusCode = 502;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(
        JSON.stringify({
          error: 'Không thể tạo giọng đọc tiếng Việt lúc này. Vui lòng thử lại.',
        })
      );
    }
  };

  return {
    name: 'moneytext-edge-tts-middleware',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        void handleTts(req, res, next);
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        void handleTts(req, res, next);
      });
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      edgeTtsViteMiddleware(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
