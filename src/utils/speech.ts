export type SpeechVoiceGender = 'female' | 'male';

let activeSessionId = 0;
let activeAudio: HTMLAudioElement | null = null;
let activeAbortController: AbortController | null = null;

const audioUrlCache = new Map<string, string>();
const MAX_CACHE_ENTRIES = 40;

function setCachedUrl(key: string, url: string): void {
  if (audioUrlCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = audioUrlCache.keys().next().value;
    if (oldestKey) {
      const oldestUrl = audioUrlCache.get(oldestKey);
      if (oldestUrl) URL.revokeObjectURL(oldestUrl);
      audioUrlCache.delete(oldestKey);
    }
  }
  audioUrlCache.set(key, url);
}

function playBlobUrl(
  url: string,
  rate: number,
  sessionId: number,
  callbacks: {
    onPlaying?: () => void;
    onEnd?: () => void;
    onError?: (message: string) => void;
  }
): void {
  if (sessionId !== activeSessionId) return;

  const audio = new Audio(url);
  audio.playbackRate = Math.min(2, Math.max(0.5, rate || 1));
  activeAudio = audio;

  audio.onended = () => {
    if (activeAudio === audio) activeAudio = null;
    if (sessionId === activeSessionId) {
      callbacks.onEnd?.();
    }
  };

  audio.onerror = () => {
    if (activeAudio === audio) activeAudio = null;
    if (sessionId === activeSessionId) {
      callbacks.onEnd?.();
      callbacks.onError?.('Không thể phát tệp âm thanh trên trình duyệt này.');
    }
  };

  audio
    .play()
    .then(() => {
      if (sessionId === activeSessionId) {
        callbacks.onPlaying?.();
      }
    })
    .catch(() => {
      if (activeAudio === audio) activeAudio = null;
      if (sessionId === activeSessionId) {
        callbacks.onEnd?.();
        callbacks.onError?.(
          'Trình duyệt chặn phát âm thanh tự động. Hãy nhấn lại nút Đọc.'
        );
      }
    });
}

export function stopSpeaking(): void {
  activeSessionId += 1;

  if (activeAbortController) {
    activeAbortController.abort();
    activeAbortController = null;
  }

  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio.onended = null;
    activeAudio.onerror = null;
    activeAudio = null;
  }
}

export async function speakVietnameseText(
  text: string,
  options: {
    rate: number;
    voice: SpeechVoiceGender;
  },
  callbacks: {
    onLoading?: () => void;
    onPlaying?: () => void;
    onEnd?: () => void;
    onError?: (message: string) => void;
  }
): Promise<void> {
  const cleanText = text.trim();
  if (!cleanText) return;

  stopSpeaking();
  const sessionId = activeSessionId;

  const cacheKey = `${options.voice}::${cleanText}`;
  const cachedUrl = audioUrlCache.get(cacheKey);
  if (cachedUrl) {
    playBlobUrl(cachedUrl, options.rate, sessionId, callbacks);
    return;
  }

  const controller = new AbortController();
  activeAbortController = controller;
  callbacks.onLoading?.();

  try {
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: cleanText, voice: options.voice }),
      signal: controller.signal,
    });

    if (controller.signal.aborted || sessionId !== activeSessionId) {
      return;
    }

    if (!res.ok) {
      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      callbacks.onEnd?.();
      callbacks.onError?.(
        errData.error ||
          `Không thể phát giọng đọc tiếng Việt (HTTP ${res.status}). Hãy khởi động lại server (npm run dev).`
      );
      return;
    }

    const blob = await res.blob();
    if (controller.signal.aborted || sessionId !== activeSessionId) {
      return;
    }

    if (blob.size === 0) {
      callbacks.onEnd?.();
      callbacks.onError?.('Không nhận được dữ liệu âm thanh. Vui lòng thử lại.');
      return;
    }

    const blobUrl = URL.createObjectURL(blob);
    setCachedUrl(cacheKey, blobUrl);
    playBlobUrl(blobUrl, options.rate, sessionId, callbacks);
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return;
    }
    if (sessionId === activeSessionId) {
      callbacks.onEnd?.();
      callbacks.onError?.(
        'Lỗi kết nối máy chủ đọc tiếng Việt. Hãy đảm bảo server Money Text Pro đang chạy.'
      );
    }
  } finally {
    if (activeAbortController === controller) {
      activeAbortController = null;
    }
  }
}
