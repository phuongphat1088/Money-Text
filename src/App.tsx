import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  Check,
  Copy,
  Loader2,
  Minus,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { TopBar, type AppView } from './components/TopBar';
import { FormatOptionsPanel } from './components/FormatOptionsPanel';
import { InvoicePreview } from './components/InvoicePreview';
import { BatchConverterView } from './components/BatchConverterView';
import { HistoryView } from './components/HistoryView';
import {
  convertAmountToVietnamese,
  type CurrencyFormatOptions,
} from './utils/vnCurrency';
import {
  DEFAULT_FORMAT_OPTIONS,
  FORMAT_PRESETS,
  QUICK_TEST_SAMPLES,
  detectMatchingPreset,
  type PresetId,
} from './utils/presets';
import {
  addHistoryEntry,
  loadHistory,
  saveHistory,
  type HistoryEntry,
} from './utils/history';
import {
  speakVietnameseText,
  stopSpeaking,
  type SpeechVoiceId,
} from './utils/speech';

type SpeechState = 'idle' | 'loading' | 'playing';

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('converter');
  const [rawInput, setRawInput] = useState('125.450.000');
  const [options, setOptions] = useState<CurrencyFormatOptions>(
    DEFAULT_FORMAT_OPTIONS
  );
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());

  const [copiedMain, setCopiedMain] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [speechState, setSpeechState] = useState<SpeechState>('idle');
  const [speechRate, setSpeechRate] = useState<number>(1.0);
  const [speechVoice, setSpeechVoice] = useState<SpeechVoiceId>('Kore');
  const [speechError, setSpeechError] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);

  const result = useMemo(
    () => convertAmountToVietnamese(rawInput, options),
    [rawInput, options]
  );

  const activePresetId = useMemo(
    () => detectMatchingPreset(options),
    [options]
  );

  const activePresetLabel = useMemo(() => {
    if (!activePresetId) return 'Cấu hình tùy chỉnh';
    return (
      FORMAT_PRESETS.find((p) => p.id === activePresetId)?.name ||
      'Cấu hình tùy chỉnh'
    );
  }, [activePresetId]);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const handlePatchOptions = (patch: Partial<CurrencyFormatOptions>) => {
    setOptions((prev) => ({ ...prev, ...patch }));
  };

  const handleApplyPreset = (presetId: PresetId) => {
    const preset = FORMAT_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setOptions((prev) => ({ ...prev, ...preset.options }));
  };

  const handleResetOptions = () => {
    setOptions(DEFAULT_FORMAT_OPTIONS);
  };

  const recordToHistory = () => {
    if (result.status !== 'ok') return;
    setHistory((prev) =>
      addHistoryEntry(prev, {
        rawInput: rawInput.trim(),
        formattedNumber: result.formattedNumber,
        displayUnit: result.displayUnit,
        outputText: result.outputText,
        presetLabel: activePresetLabel,
        options: { ...options },
      })
    );
  };

  const handleCopyResult = async () => {
    if (result.status !== 'ok') return;
    try {
      await navigator.clipboard.writeText(result.outputText);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = result.outputText;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    recordToHistory();
    setCopiedMain(true);
    window.setTimeout(() => setCopiedMain(false), 1800);
  };

  const handleManualSaveHistory = () => {
    if (result.status !== 'ok') return;
    recordToHistory();
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1500);
  };

  const handleToggleNegative = () => {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      setRawInput('-');
      inputRef.current?.focus();
      return;
    }
    if (trimmed.startsWith('-')) {
      setRawInput(trimmed.slice(1).trim());
    } else if (trimmed.startsWith('(') && trimmed.endsWith(')')) {
      setRawInput(trimmed.slice(1, -1).trim());
    } else {
      setRawInput(`-${trimmed}`);
    }
  };

  const handleToggleSpeak = () => {
    setSpeechError(null);
    if (speechState !== 'idle') {
      stopSpeaking();
      setSpeechState('idle');
      return;
    }
    if (result.status !== 'ok') return;
    void speakVietnameseText(
      result.speechText,
      { rate: speechRate, voice: speechVoice },
      {
        onLoading: () => setSpeechState('loading'),
        onPlaying: () => setSpeechState('playing'),
        onEnd: () => setSpeechState('idle'),
        onError: (msg) => {
          setSpeechState('idle');
          setSpeechError(msg);
        },
      }
    );
  };

  const handleRestoreHistory = (entry: HistoryEntry) => {
    setRawInput(entry.rawInput);
    setOptions(entry.options);
    setActiveView('converter');
  };

  const handleDeleteHistory = (id: string) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveHistory(next);
      return next;
    });
  };

  const handleClearHistory = () => {
    setHistory([]);
    saveHistory([]);
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        activeView={activeView}
        onSelectView={(view) => {
          stopSpeaking();
          setSpeechState('idle');
          setActiveView(view);
        }}
        historyCount={history.length}
        canQuickCopy={result.status === 'ok'}
        copiedTop={copiedMain}
        onQuickCopy={handleCopyResult}
      />

      <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 py-4 sm:py-5">
        {activeView === 'converter' && (
          <div className="space-y-4">
            <h1 className="sr-only">
              MoneyText — Đọc số thành số tiền bằng chữ cho hóa đơn và chứng từ
            </h1>

            {/* Compact 1-Click Business Profile Bar */}
            <div
              aria-label="Cấu hình chọn nhanh theo nghiệp vụ"
              className="grid grid-cols-2 lg:grid-cols-4 gap-2"
            >
              {FORMAT_PRESETS.map((preset) => {
                const isSelected = activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleApplyPreset(preset.id)}
                    className={`text-left px-3.5 py-2.5 rounded-xl border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                      isSelected
                        ? 'bg-teal-50/80 border-teal-700 text-slate-900'
                        : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] sm:text-sm font-semibold truncate">
                        {preset.name}
                      </span>
                      {isSelected && (
                        <span className="hidden sm:inline text-[11px] font-semibold text-teal-800 shrink-0">
                          Đang dùng
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                      {preset.shortDesc}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Streamlined 2-Column Workspace */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left Column (7 cols): Unified Input + Output Card & Live Document Preview */}
              <div className="lg:col-span-7 space-y-4">
                <section
                  aria-label="Khu vực chuyển đổi số tiền"
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-200"
                >
                  {/* Top Half: Smart Numeric Input */}
                  <div className="p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor="amount-input"
                        className="text-sm font-semibold text-slate-900"
                      >
                        Nhập hoặc dán số tiền
                      </label>
                      {result.status === 'ok' ? (
                        <span className="text-xs text-slate-500 tabular-nums">
                          {result.formattedNumber} {result.displayUnit} · {result.magnitudeLabel} · {result.digitCount} chữ số
                          {result.wasRounded ? ' · Đã làm tròn' : ''}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-500">
                          Nhận dấu chấm, phẩy, khoảng trắng &amp; số âm
                        </span>
                      )}
                    </div>

                    <div className="relative flex items-center">
                      <input
                        ref={inputRef}
                        id="amount-input"
                        type="text"
                        inputMode="decimal"
                        autoComplete="off"
                        spellCheck={false}
                        value={rawInput}
                        onChange={(e) => setRawInput(e.target.value)}
                        placeholder="VD: 125.450.000 hoặc 1,250,000.50"
                        aria-invalid={result.status === 'invalid'}
                        className={`w-full h-14 pl-4 pr-24 font-mono text-2xl sm:text-[28px] font-semibold tabular-nums rounded-xl border transition-colors focus:outline-none focus:ring-2 ${
                          result.status === 'invalid'
                            ? 'border-red-400 bg-red-50/40 text-red-900 focus:border-red-600 focus:ring-red-600/15'
                            : 'border-slate-300 bg-slate-50/70 text-slate-950 focus:bg-white focus:border-teal-700 focus:ring-teal-700/15'
                        }`}
                      />
                      <div className="absolute right-2.5 flex items-center gap-1">
                        <button
                          type="button"
                          onClick={handleToggleNegative}
                          title="Đổi dấu âm / dương"
                          aria-label="Đổi dấu âm dương"
                          className={`inline-flex items-center justify-center w-9 h-9 rounded-lg border text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-teal-700 ${
                            result.isNegative
                              ? 'bg-red-50 border-red-200 text-red-700'
                              : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                          }`}
                        >
                          <Minus className="w-4 h-4" aria-hidden="true" />
                        </button>
                        {rawInput && (
                          <button
                            type="button"
                            onClick={() => {
                              setRawInput('');
                              inputRef.current?.focus();
                            }}
                            title="Xóa số tiền"
                            aria-label="Xóa số tiền"
                            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors focus-visible:outline-2 focus-visible:outline-teal-700"
                          >
                            <X className="w-4 h-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Quick Test Samples */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs text-slate-500 mr-0.5">
                        Thử nhanh:
                      </span>
                      {QUICK_TEST_SAMPLES.map((sample) => (
                        <button
                          key={sample.value}
                          type="button"
                          onClick={() => setRawInput(sample.value)}
                          title={sample.note}
                          className={`px-2 py-1 text-xs font-mono tabular-nums rounded-md transition-colors whitespace-nowrap ${
                            rawInput.trim() === sample.value
                              ? 'bg-teal-50 text-teal-800 font-semibold'
                              : 'text-slate-600 bg-slate-100 hover:bg-slate-200/80'
                          }`}
                        >
                          {sample.label}
                        </button>
                      ))}
                    </div>

                    {result.status === 'invalid' && (
                      <div
                        role="alert"
                        className="flex items-start gap-2 p-3 text-xs sm:text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg"
                      >
                        <AlertCircle
                          className="w-4 h-4 shrink-0 mt-0.5 text-red-600"
                          aria-hidden="true"
                        />
                        <span>{result.error}</span>
                      </div>
                    )}
                  </div>

                  {/* Bottom Half: Focal Output + Action Toolbar */}
                  <div className="p-4 sm:p-5 bg-slate-50/50 space-y-4">
                    {result.status === 'ok' ? (
                      <>
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                            <span className="font-semibold text-slate-700">
                              Bằng chữ
                            </span>
                            <span>
                              {result.detectedFormat} · {result.outputText.length} ký tự
                            </span>
                          </div>
                          <div
                            data-testid="conversion-output"
                            className="min-h-[76px] p-4 bg-white border border-slate-200 rounded-lg text-lg sm:text-[21px] font-semibold text-slate-950 leading-relaxed whitespace-pre-line break-words select-all"
                          >
                            {result.outputText}
                          </div>
                        </div>

                        {/* Unified Action Toolbar: Copy + Save + Vietnamese Voice TTS */}
                        <div className="flex flex-wrap items-center justify-between gap-2.5">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={handleCopyResult}
                              className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                                copiedMain
                                  ? 'bg-emerald-700 text-white'
                                  : 'bg-teal-700 text-white hover:bg-teal-800'
                              }`}
                            >
                              {copiedMain ? (
                                <>
                                  <Check className="w-4 h-4" aria-hidden="true" />
                                  <span>Đã sao chép</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-4 h-4" aria-hidden="true" />
                                  <span>Sao chép</span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={handleManualSaveHistory}
                              className="inline-flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-teal-700"
                            >
                              {savedNotice ? (
                                <>
                                  <Check className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                                  <span>Đã lưu</span>
                                </>
                              ) : (
                                <>
                                  <BookmarkPlus className="w-4 h-4" aria-hidden="true" />
                                  <span>Lưu</span>
                                </>
                              )}
                            </button>
                          </div>

                          {/* Native Vietnamese TTS Controls */}
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={handleToggleSpeak}
                              className={`inline-flex items-center gap-2 px-3.5 py-2.5 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-teal-700 ${
                                speechState !== 'idle'
                                  ? 'bg-teal-50 border-teal-700 text-teal-900'
                                  : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
                              }`}
                            >
                              {speechState === 'loading' ? (
                                <>
                                  <Loader2
                                    className="w-4 h-4 animate-spin text-teal-700"
                                    aria-hidden="true"
                                  />
                                  <span>Đang tạo giọng...</span>
                                </>
                              ) : speechState === 'playing' ? (
                                <>
                                  <Square
                                    className="w-3.5 h-3.5 fill-current text-teal-800"
                                    aria-hidden="true"
                                  />
                                  <span>Dừng đọc</span>
                                </>
                              ) : (
                                <>
                                  <Volume2 className="w-4 h-4 text-teal-700" aria-hidden="true" />
                                  <span>Đọc tiếng Việt</span>
                                </>
                              )}
                            </button>

                            <label htmlFor="tts-voice-select" className="sr-only">
                              Giọng đọc tiếng Việt
                            </label>
                            <select
                              id="tts-voice-select"
                              value={speechVoice}
                              onChange={(e) => {
                                stopSpeaking();
                                setSpeechState('idle');
                                setSpeechVoice(e.target.value as SpeechVoiceId);
                              }}
                              aria-label="Giọng đọc"
                              className="h-10 px-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                            >
                              <option value="Kore">Giọng Nữ</option>
                              <option value="Puck">Giọng Nam</option>
                            </select>

                            <label htmlFor="tts-rate-select" className="sr-only">
                              Tốc độ đọc thành tiếng
                            </label>
                            <select
                              id="tts-rate-select"
                              value={speechRate}
                              onChange={(e) =>
                                setSpeechRate(Number(e.target.value))
                              }
                              aria-label="Tốc độ đọc"
                              className="h-10 px-2 text-xs font-mono tabular-nums text-slate-700 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                            >
                              <option value={0.85}>0.85x</option>
                              <option value={1}>1.0x</option>
                              <option value={1.2}>1.2x</option>
                            </select>
                          </div>
                        </div>

                        {speechError && (
                          <p
                            role="status"
                            className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2"
                          >
                            {speechError}
                          </p>
                        )}
                      </>
                    ) : result.status === 'empty' ? (
                      <div className="py-6 text-center space-y-1">
                        <p className="text-sm font-medium text-slate-700">
                          Nhập số tiền phía trên để chuyển đổi tự động
                        </p>
                        <p className="text-xs text-slate-500">
                          Ví dụ: 125.450.000 · 1.000.005 · 1,250,000.50
                        </p>
                      </div>
                    ) : (
                      <div className="py-6 text-center">
                        <p className="text-sm font-medium text-red-700">
                          Kiểm tra lại định dạng số ở ô nhập phía trên.
                        </p>
                      </div>
                    )}
                  </div>
                </section>

                {/* Live Invoice / Receipt / Bank Check Preview */}
                <InvoicePreview result={result} options={options} />
              </div>

              {/* Right Column (5 cols): Streamlined 4-Tab Formatting Inspector */}
              <div className="lg:col-span-5">
                <FormatOptionsPanel
                  options={options}
                  onChange={handlePatchOptions}
                  onReset={handleResetOptions}
                />
              </div>
            </div>
          </div>
        )}

        {activeView === 'batch' && (
          <BatchConverterView
            options={options}
            activePresetLabel={activePresetLabel}
          />
        )}

        {activeView === 'history' && (
          <HistoryView
            entries={history}
            onRestore={handleRestoreHistory}
            onDelete={handleDeleteHistory}
            onClearAll={handleClearHistory}
            onGoConverter={() => setActiveView('converter')}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-auto">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>MoneyText · Đọc số tiền hóa đơn &amp; chứng từ kế toán</span>
          <span>Độ chính xác tuyệt đối đến hàng tỷ tỷ (BigInt)</span>
        </div>
      </footer>
    </div>
  );
}
