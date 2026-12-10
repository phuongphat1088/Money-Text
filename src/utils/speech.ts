export type SpeechVoiceId = 'Kore' | 'Puck';

let activeAudio: HTMLAudioElement | null = null;
let activeAbortController: AbortController | null = null;
const audioUrlCache = new Map<string, string>();
const MAX_CACHE_ENTRIES = 24;

function base64ToBlobUrl(base64: string, mimeType: string): string {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType || 'audio/wav' });
  return URL.createObjectURL(blob);
}

export function stopSpeaking(): void {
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
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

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
  callbacks: {
    onPlaying?: () => void;
    onEnd?: () => void;
    onError?: (message: string) => void;
  }
): void {
  const audio = new Audio(url);
  audio.playbackRate = rate;
  activeAudio = audio;

  audio.onended = () => {
    if (activeAudio === audio) {
      activeAudio = null;
    }
    callbacks.onEnd?.();
  };

  audio.onerror = () => {
    if (activeAudio === audio) {
      activeAudio = null;
    }
    callbacks.onEnd?.();
    callbacks.onError?.('Không thể phát tệp âm thanh trên trình duyệt này.');
  };

  audio
    .play()
    .then(() => {
      callbacks.onPlaying?.();
    })
    .catch(() => {
      if (activeAudio === audio) {
        activeAudio = null;
      }
      callbacks.onEnd?.();
      callbacks.onError?.('Trình duyệt chặn phát âm thanh tự động. Hãy nhấn lại nút Đọc tiếng Việt.');
    });
}

async function tryBrowserVietnameseVoice(
  text: string,
  rate: number,
  callbacks: {
    onPlaying?: () => void;
    onEnd?: () => void;
    onError?: (message: string) => void;
  }
): Promise<boolean> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }

  let voices = window.speechSynthesis.getVoices();
  if (voices.length === 0) {
    voices = await new Promise<SpeechSynthesisVoice[]>((resolve) => {
      const timeout = window.setTimeout(() => resolve(window.speechSynthesis.getVoices()), 400);
      const handler = () => {
        window.clearTimeout(timeout);
        window.speechSynthesis.removeEventListener('voiceschanged', handler);
        resolve(window.speechSynthesis.getVoices());
      };
      window.speechSynthesis.addEventListener('voiceschanged', handler);
    });
  }

  const viVoice =
    voices.find((v) => v.lang.toLowerCase() === 'vi-vn') ||
    voices.find((v) => v.lang.toLowerCase().startsWith('vi'));

  if (!viVoice) {
    return false;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'vi-VN';
  utterance.voice = viVoice;
  utterance.rate = rate;
  utterance.onstart = () => callbacks.onPlaying?.();
  utterance.onend = () => callbacks.onEnd?.();
  utterance.onerror = () => {
    callbacks.onEnd?.();
    callbacks.onError?.('Không thể phát giọng đọc trình duyệt.');
  };
  window.speechSynthesis.speak(utterance);
  return true;
}

export async function speakVietnameseText(
  text: string,
  options: {
    rate: number;
    voice: SpeechVoiceId;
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

  const cacheKey = `${options.voice}::${cleanText}`;
  const cachedUrl = audioUrlCache.get(cacheKey);
  if (cachedUrl) {
    playBlobUrl(cachedUrl, options.rate, callbacks);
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

    const data = (await res.json().catch(() => ({}))) as {
      audioBase64?: string;
      mimeType?: string;
      error?: string;
    };

    if (controller.signal.aborted) {
      return;
    }

    if (!res.ok || !data.audioBase64) {
      // Fallback to native Vietnamese browser voice only if actually installed
      const spokeLocally = await tryBrowserVietnameseVoice(cleanText, options.rate, callbacks);
      if (!spokeLocally) {
        callbacks.onEnd?.();
        callbacks.onError?.(
          data.error || 'Không thể phát giọng đọc tiếng Việt lúc này. Vui lòng thử lại.'
        );
      }
      return;
    }

    const blobUrl = base64ToBlobUrl(data.audioBase64, data.mimeType || 'audio/wav');
    setCachedUrl(cacheKey, blobUrl);
    playBlobUrl(blobUrl, options.rate, callbacks);
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return;
    }
    const spokeLocally = await tryBrowserVietnameseVoice(cleanText, options.rate, callbacks);
    if (!spokeLocally) {
      callbacks.onEnd?.();
      callbacks.onError?.('Lỗi kết nối dịch vụ đọc tiếng Việt. Vui lòng thử lại.');
    }
  } finally {
    if (activeAbortController === controller) {
      activeAbortController = null;
    }
  }
}
