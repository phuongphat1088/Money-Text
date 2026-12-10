import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// speechMetadata and speechConfig require v1beta on @google/genai >= 3.0.0
const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const ALLOWED_VOICES = new Set(['Kore', 'Puck']);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/tts', async (req, res) => {
    try {
      const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      const requestedVoice = typeof req.body?.voice === 'string' ? req.body.voice : 'Kore';
      const voiceName = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : 'Kore';

      if (!rawText) {
        return res.status(400).json({ error: 'Thiếu nội dung cần đọc.' });
      }
      if (rawText.length > 600) {
        return res.status(400).json({ error: 'Nội dung đọc quá dài (tối đa 600 ký tự).' });
      }

      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({
          error: 'Chưa cấu hình GEMINI_API_KEY cho dịch vụ giọng đọc tiếng Việt.',
        });
      }

      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: rawText,
                speechMetadata: {
                  style:
                    'Clear, articulate native Vietnamese speaker reading an official invoice currency amount accurately and evenly',
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });

      const inlineData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      const base64Audio = inlineData?.data;
      const mimeType = inlineData?.mimeType || 'audio/wav';

      if (!base64Audio) {
        return res.status(502).json({
          error: 'Không nhận được dữ liệu âm thanh từ máy chủ giọng đọc.',
        });
      }

      return res.json({
        audioBase64: base64Audio,
        mimeType,
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Lỗi máy chủ khi tạo giọng đọc tiếng Việt.';
      console.error('TTS error:', message);
      return res.status(500).json({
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
