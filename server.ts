import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { synthesizeVietnameseAudio } from './ttsEngine';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/tts', async (req, res) => {
    try {
      const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      const rawVoice = typeof req.body?.voice === 'string' ? req.body.voice : 'female';

      if (!rawText) {
        return res.status(400).json({ error: 'Thiếu nội dung cần đọc.' });
      }
      if (rawText.length > 600) {
        return res.status(400).json({ error: 'Nội dung đọc quá dài (tối đa 600 ký tự).' });
      }

      const audioBuffer = await synthesizeVietnameseAudio(rawText, rawVoice);

      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Cache-Control', 'private, max-age=3600');
      return res.send(audioBuffer);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Lỗi máy chủ khi tạo giọng đọc tiếng Việt.';
      console.error('Edge TTS error:', message);
      return res.status(502).json({
        error: 'Không thể tạo giọng đọc tiếng Việt lúc này. Vui lòng thử lại.',
      });
    }
  });

  if (!IS_PROD) {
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
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
