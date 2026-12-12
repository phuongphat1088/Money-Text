import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

export type VoiceKey = 'female' | 'male';

const EDGE_VOICE_MAP: Record<VoiceKey, string> = {
  female: 'vi-VN-HoaiMyNeural',
  male: 'vi-VN-NamMinhNeural',
};

const CONNECTION_TIMEOUT_MS = 10_000;
const SYNTHESIS_TIMEOUT_MS = 15_000;
const MAX_TTS_CACHE = 80;

const ttsCache = new Map<string, Buffer>();
const inFlightRequests = new Map<string, Promise<Buffer>>();

function setTtsCache(key: string, buffer: Buffer): void {
  if (ttsCache.size >= MAX_TTS_CACHE) {
    const oldestKey = ttsCache.keys().next().value;
    if (oldestKey) ttsCache.delete(oldestKey);
  }
  ttsCache.set(key, buffer);
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function synthesizeOnceWithEdge(
  text: string,
  voiceKey: VoiceKey
): Promise<Buffer> {
  const client = new MsEdgeTTS({
    connectionTimeoutMs: CONNECTION_TIMEOUT_MS,
    synthesisTimeoutMs: SYNTHESIS_TIMEOUT_MS,
  });

  try {
    await client.setMetadata(
      EDGE_VOICE_MAP[voiceKey],
      OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3
    );

    const { audioStream } = client.toStream(escapeXml(text));
    const chunks: Buffer[] = [];

    await new Promise<void>((resolve, reject) => {
      audioStream.on('data', (chunk: Buffer | Uint8Array) => {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      });
      audioStream.on('end', () => resolve());
      audioStream.on('error', (err: Error) => reject(err));
    });

    const buffer = Buffer.concat(chunks);
    if (buffer.length === 0) {
      throw new Error('Edge TTS returned empty audio buffer');
    }
    return buffer;
  } finally {
    try {
      client.close();
    } catch {
      // Ignore close error
    }
  }
}

async function synthesizeWithRetry(
  text: string,
  voiceKey: VoiceKey
): Promise<Buffer> {
  try {
    return await synthesizeOnceWithEdge(text, voiceKey);
  } catch {
    return await synthesizeOnceWithEdge(text, voiceKey);
  }
}

export async function synthesizeVietnameseAudio(
  rawText: string,
  rawVoice: string
): Promise<Buffer> {
  const text = rawText.trim();
  const voiceKey: VoiceKey = rawVoice === 'male' ? 'male' : 'female';
  const cacheKey = `${voiceKey}::${text}`;

  const cached = ttsCache.get(cacheKey);
  if (cached) return cached;

  const existing = inFlightRequests.get(cacheKey);
  if (existing) return existing;

  const request = synthesizeWithRetry(text, voiceKey)
    .then((audioBuffer) => {
      setTtsCache(cacheKey, audioBuffer);
      return audioBuffer;
    })
    .finally(() => {
      inFlightRequests.delete(cacheKey);
    });

  inFlightRequests.set(cacheKey, request);
  return request;
}
