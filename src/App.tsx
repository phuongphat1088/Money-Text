import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bank,
  BookmarkSimple,
  Buildings,
  Check,
  CircleNotch,
  Copy,
  FileText,
  Minus,
  Receipt,
  SlidersHorizontal,
  SpeakerHigh,
  Stop,
  WarningCircle,
  X,
} from '@phosphor-icons/react';
import { TopBar, type AppView } from './components/TopBar';
import { FormatOptionsPanel } from './components/FormatOptionsPanel';
import { InvoicePreviewModal } from './components/InvoicePreviewModal';
import { BatchConverterView } from './components/BatchConverterView';
import { HistoryView } from './components/HistoryView';
import {
  convertAmountToVietnamese,
  normalizeAmountInput,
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
  type SpeechVoiceGender,
} from './utils/speech';
import {
  isSfxEnabled,
  playClearPop,
  playCopySuccess,
  playKeyTick,
  playModalOpen,
  playOptionClick,
  playSaveSuccess,
  setSfxEnabled,
} from './utils/sfx';

type SpeechState = 'idle' | 'loading' | 'playing';
type MobilePane = 'input' | 'options';

function PresetIcon({ id, active }: { id: PresetId; active: boolean }) {
  const weight = active ? 'fill' : 'regular';
  const cls = `w-3.5 h-3.5 shrink-0 ${active ? 'text-white' : 'text-zinc-400'}`;
  switch (id) {
    case 'contract_admin':
      return <FileText className={cls} weight={weight} aria-hidden="true" />;
    case 'e_invoice':
      return <Receipt className={cls} weight={weight} aria-hidden="true" />;
    case 'bank_check':
      return <Bank className={cls} weight={weight} aria-hidden="true" />;
    case 'southern_business':
      return <Buildings className={cls} weight={weight} aria-hidden="true" />;
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('converter');
  const [mobilePane, setMobilePane] = useState<MobilePane>('input');
  const [rawInput, setRawInput] = useState('125.450.000');
  const [options, setOptions] = useState<CurrencyFormatOptions>(
    DEFAULT_FORMAT_OPTIONS
  );
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());

  const [copiedMain, setCopiedMain] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [speechState, setSpeechState] = useState<SpeechState>('idle');
  const [speechRate, setSpeechRate] = useState<number>(1.0);
  const [speechVoice, setSpeechVoice] = useState<SpeechVoiceGender>('female');
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [sfxOn, setSfxOn] = useState<boolean>(() => isSfxEnabled());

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
    playOptionClick();
    setOptions((prev) => ({ ...prev, ...preset.options }));
  };

  const handleResetOptions = () => {
    playClearPop();
    setOptions(DEFAULT_FORMAT_OPTIONS);
  };

  const handleToggleSfx = () => {
    const next = !sfxOn;
    setSfxOn(next);
    setSfxEnabled(next);
    if (next) {
      playModalOpen();
    }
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
    playCopySuccess();
    setCopiedMain(true);
    window.setTimeout(() => setCopiedMain(false), 1800);
  };

  const handleManualSaveHistory = () => {
    if (result.status !== 'ok') return;
    recordToHistory();
    playSaveSuccess();
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1500);
  };

  const handleToggleNegative = () => {
    playOptionClick();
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
    setMobilePane('input');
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
    <div
      id="top"
      className="h-dvh w-full overflow-hidden flex flex-col glass-canvas text-zinc-50"
    >
      <TopBar
        activeView={activeView}
        onSelectView={(view) => {
          playOptionClick();
          stopSpeaking();
          setSpeechState('idle');
          setActiveView(view);
        }}
        historyCount={history.length}
        canQuickCopy={result.status === 'ok'}
        copiedTop={copiedMain}
        onQuickCopy={handleCopyResult}
        sfxEnabled={sfxOn}
        onToggleSfx={handleToggleSfx}
      />

      <main className="flex-1 min-h-0 w-full max-w-[1440px] mx-auto px-3 sm:px-5 py-2.5 sm:py-3 flex flex-col overflow-hidden">
        {activeView === 'converter' && (
          <div className="flex-1 min-h-0 flex flex-col gap-2.5 sm:gap-3 overflow-hidden">
            <h1 className="sr-only">
              Money Text Pro — Đọc số thành số tiền bằng chữ cho hóa đơn và chứng từ
            </h1>

            {/* Compact 1-Click Business Profile Bar */}
            <div
              aria-label="Cấu hình chọn nhanh theo nghiệp vụ"
              className="shrink-0 grid grid-cols-2 lg:grid-cols-4 gap-2"
            >
              {FORMAT_PRESETS.map((preset) => {
                const isSelected = activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleApplyPreset(preset.id)}
                    className={`text-left px-3 py-2 rounded-xl border transition-all active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70 backdrop-blur-xl ${
                      isSelected
                        ? 'bg-white/[0.12] border-white/30 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_10px_28px_-14px_rgba(255,255,255,0.22)]'
                        : 'bg-white/[0.04] border-white/[0.09] hover:border-white/20 hover:bg-white/[0.08] text-zinc-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <PresetIcon id={preset.id} active={isSelected} />
                        <span className="text-xs sm:text-[13px] font-semibold truncate">
                          {preset.name}
                        </span>
                      </div>
                      {isSelected && (
                        <span className="hidden xl:inline-flex items-center px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded bg-white/15 text-white border border-white/25 shrink-0">
                          Đang dùng
                        </span>
                      )}
                    </div>
                    <p className="hidden sm:block text-[11px] text-zinc-400 mt-0.5 truncate">
                      {preset.shortDesc}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Mobile / Tablet Compact Pane Switcher (< lg only) */}
            <div
              role="tablist"
              aria-label="Chuyển vùng làm việc"
              className="lg:hidden shrink-0 grid grid-cols-2 gap-1 p-1 glass-panel rounded-xl"
            >
              {(
                [
                  { id: 'input', label: 'Chuyển đổi' },
                  { id: 'options', label: 'Tùy chỉnh' },
                ] as const
              ).map((pane) => (
                <button
                  key={pane.id}
                  type="button"
                  role="tab"
                  aria-selected={mobilePane === pane.id}
                  onClick={() => {
                    playOptionClick();
                    setMobilePane(pane.id);
                  }}
                  className={`py-1.5 px-2 text-xs font-medium rounded-lg transition-colors ${
                    mobilePane === pane.id
                      ? 'bg-white/15 text-white font-semibold ring-1 ring-white/25'
                      : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {pane.label}
                </button>
              ))}
            </div>

            {/* Viewport-Fitted 2-Column Workspace */}
            <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 overflow-hidden">
              {/* Left Column (7 cols): Flexible Input + Auto-Expanding Output Card */}
              <div
                className={`lg:col-span-7 min-h-0 flex-col overflow-hidden ${
                  mobilePane === 'options' ? 'hidden lg:flex' : 'flex'
                }`}
              >
                <section
                  aria-label="Khu vực chuyển đổi số tiền"
                  className="w-full max-h-full glass-panel rounded-2xl overflow-hidden divide-y divide-white/[0.09] flex flex-col min-h-0"
                >
                  {/* Top Half: Smart Numeric Input (Calculator Well) */}
                  <div className="p-3.5 sm:p-4 space-y-2.5 shrink-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor="amount-input"
                        className="text-xs sm:text-sm font-semibold text-zinc-100"
                      >
                        Nhập hoặc dán số tiền
                      </label>
                      {result.status === 'ok' ? (
                        <span className="text-[11px] sm:text-xs text-zinc-400 tabular-nums truncate">
                          <span className="text-zinc-100 font-mono font-semibold">
                            {result.formattedNumber} {result.displayUnit}
                          </span>{' '}
                          · {result.magnitudeLabel} · {result.digitCount} chữ số
                          {result.wasRounded ? ' · Đã làm tròn' : ''}
                        </span>
                      ) : (
                        <span className="text-[11px] sm:text-xs text-zinc-400">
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
                        onChange={(e) => {
                          playKeyTick();
                          setRawInput(normalizeAmountInput(e.target.value));
                        }}
                        placeholder="VD: 125.450.000 hoặc dán 1,250,000 đ"
                        aria-invalid={result.status === 'invalid'}
                        className={`w-full h-13 sm:h-15 pl-4 pr-22 font-mono text-xl sm:text-2xl xl:text-[30px] font-semibold tracking-tight tabular-nums rounded-xl transition-all focus:outline-none focus:ring-2 placeholder:text-zinc-600 ${
                          result.status === 'invalid'
                            ? 'border border-red-400/50 bg-red-950/25 text-red-200 focus:border-red-400 focus:ring-red-400/20'
                            : 'glass-well text-white focus:border-white/35 focus:ring-white/15'
                        }`}
                      />
                      <div className="absolute right-2 flex items-center gap-1">
                        <button
                          type="button"
                          onClick={handleToggleNegative}
                          title="Đổi dấu âm / dương"
                          aria-label="Đổi dấu âm dương"
                          className={`inline-flex items-center justify-center w-8 h-8 rounded-lg text-sm font-medium transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-white/70 ${
                            result.isNegative
                              ? 'bg-red-500/20 border border-red-400/40 text-red-200'
                              : 'glass-key text-zinc-300 hover:text-white'
                          }`}
                        >
                          <Minus className="w-3.5 h-3.5" weight="bold" aria-hidden="true" />
                        </button>
                        {rawInput && (
                          <button
                            type="button"
                            onClick={() => {
                              playClearPop();
                              setRawInput('');
                              inputRef.current?.focus();
                            }}
                            title="Xóa số tiền"
                            aria-label="Xóa số tiền"
                            className="inline-flex items-center justify-center w-8 h-8 rounded-lg glass-key text-zinc-300 hover:text-white transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-white/70"
                          >
                            <X className="w-3.5 h-3.5" weight="bold" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Quick Test Samples (Glass Keycaps) */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] text-zinc-400 mr-0.5">
                        Thử nhanh:
                      </span>
                      {QUICK_TEST_SAMPLES.map((sample) => (
                        <button
                          key={sample.value}
                          type="button"
                          onClick={() => {
                            playOptionClick();
                            setRawInput(sample.value);
                          }}
                          title={sample.note}
                          className={`px-2 py-0.5 text-[11px] font-mono tabular-nums rounded-md border transition-all active:scale-95 whitespace-nowrap ${
                            rawInput.trim() === sample.value
                              ? 'bg-white/18 border-white/35 text-white font-semibold'
                              : 'text-zinc-400 bg-white/[0.04] border-white/[0.09] hover:text-zinc-100 hover:bg-white/[0.09] hover:border-white/20'
                          }`}
                        >
                          {sample.label}
                        </button>
                      ))}
                    </div>

                    {result.status === 'invalid' && (
                      <div
                        role="alert"
                        className="flex items-start gap-2 p-2.5 text-xs text-red-200 bg-red-950/35 border border-red-400/35 rounded-lg"
                      >
                        <WarningCircle
                          className="w-4 h-4 shrink-0 mt-0.5 text-red-300"
                          weight="fill"
                          aria-hidden="true"
                        />
                        <span>{result.error}</span>
                      </div>
                    )}
                  </div>

                  {/* Bottom Half: Flexible Auto-Expanding Output + Action Toolbar */}
                  <div className="flex-1 min-h-0 p-3.5 sm:p-5 bg-black/15 flex flex-col gap-3.5 overflow-hidden">
                    {result.status === 'ok' ? (
                      <>
                        <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
                          <div className="flex items-center justify-between gap-2 text-xs text-zinc-400 shrink-0">
                            <span className="font-semibold text-zinc-200 uppercase tracking-wider text-[11px]">
                              Bằng chữ
                            </span>
                            <span className="font-mono text-[11px] text-zinc-400">
                              {result.detectedFormat} · {result.outputText.length} ký tự
                            </span>
                          </div>
                          <div
                            data-testid="conversion-output"
                            className={`min-h-[96px] flex-1 p-4 sm:p-5 glass-well rounded-xl font-semibold text-white whitespace-pre-line break-words select-all overflow-y-auto flex flex-col transition-all ${
                              result.outputText.length > 180
                                ? 'text-sm sm:text-base xl:text-[17px] leading-relaxed'
                                : result.outputText.length > 90
                                ? 'text-base sm:text-lg xl:text-[19px] leading-relaxed'
                                : 'text-lg sm:text-xl xl:text-[22px] leading-snug'
                            }`}
                          >
                            <span className="my-auto block w-full">
                              {result.outputText}
                            </span>
                          </div>
                        </div>

                        {/* Unified Action Toolbar: Copy + Save + Invoice Modal + Vietnamese Voice TTS */}
                        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={handleCopyResult}
                              className={`inline-flex items-center gap-1.5 px-3.5 h-9 text-xs sm:text-sm font-semibold rounded-lg transition-all active:scale-[0.98] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70 ${
                                copiedMain
                                  ? 'bg-white text-zinc-950 border border-white'
                                  : 'glass-cta'
                              }`}
                            >
                              {copiedMain ? (
                                <>
                                  <Check className="w-4 h-4" weight="bold" aria-hidden="true" />
                                  <span>Đã sao chép</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-4 h-4" weight="bold" aria-hidden="true" />
                                  <span>Sao chép</span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={handleManualSaveHistory}
                              className="inline-flex items-center gap-1.5 px-3 h-9 text-xs sm:text-sm font-medium text-zinc-100 glass-key rounded-lg transition-all active:scale-[0.98] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white/70"
                            >
                              {savedNotice ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-white" weight="bold" aria-hidden="true" />
                                  <span className="text-white">Đã lưu</span>
                                </>
                              ) : (
                                <>
                                  <BookmarkSimple className="w-3.5 h-3.5 text-zinc-400" weight="regular" aria-hidden="true" />
                                  <span>Lưu</span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                playModalOpen();
                                setInvoiceModalOpen(true);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 h-9 text-xs sm:text-sm font-medium text-zinc-100 glass-key rounded-lg transition-all active:scale-[0.98] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white/70"
                            >
                              <Receipt className="w-3.5 h-3.5 text-zinc-300" weight="bold" aria-hidden="true" />
                              <span>Xem chứng từ</span>
                            </button>
                          </div>

                          {/* Native Vietnamese TTS Controls */}
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={handleToggleSpeak}
                              className={`inline-flex items-center gap-1.5 px-3 h-9 text-xs sm:text-sm font-medium rounded-lg transition-all active:scale-[0.98] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white/70 ${
                                speechState !== 'idle'
                                  ? 'bg-white/20 border border-white/35 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                                  : 'glass-key text-zinc-100'
                              }`}
                            >
                              {speechState === 'loading' ? (
                                <>
                                  <CircleNotch
                                    className="w-3.5 h-3.5 animate-spin text-white"
                                    weight="bold"
                                    aria-hidden="true"
                                  />
                                  <span>Đang tạo...</span>
                                </>
                              ) : speechState === 'playing' ? (
                                <>
                                  <Stop
                                    className="w-3.5 h-3.5 text-white"
                                    weight="fill"
                                    aria-hidden="true"
                                  />
                                  <span>Dừng</span>
                                </>
                              ) : (
                                <>
                                  <SpeakerHigh
                                    className="w-3.5 h-3.5 text-zinc-200"
                                    weight="bold"
                                    aria-hidden="true"
                                  />
                                  <span>Đọc</span>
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
                                playOptionClick();
                                stopSpeaking();
                                setSpeechState('idle');
                                setSpeechVoice(e.target.value as SpeechVoiceGender);
                              }}
                              aria-label="Giọng đọc"
                              className="h-9 px-2 text-xs font-medium text-zinc-100 glass-key rounded-lg focus:outline-none focus:border-white/35"
                            >
                              <option value="female">Nữ</option>
                              <option value="male">Nam</option>
                            </select>

                            <label htmlFor="tts-rate-select" className="sr-only">
                              Tốc độ đọc thành tiếng
                            </label>
                            <select
                              id="tts-rate-select"
                              value={speechRate}
                              onChange={(e) => {
                                playOptionClick();
                                setSpeechRate(Number(e.target.value));
                              }}
                              aria-label="Tốc độ đọc"
                              className="h-9 px-2 text-xs font-mono tabular-nums text-zinc-100 glass-key rounded-lg focus:outline-none focus:border-white/35"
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
                            className="shrink-0 text-[11px] text-zinc-200 bg-white/[0.08] border border-white/20 rounded-lg px-2.5 py-1.5 truncate"
                          >
                            {speechError}
                          </p>
                        )}
                      </>
                    ) : result.status === 'empty' ? (
                      <div className="min-h-[120px] flex-1 flex flex-col items-center justify-center text-center space-y-1">
                        <p className="text-sm font-medium text-zinc-100">
                          Nhập số tiền phía trên để chuyển đổi tự động
                        </p>
                        <p className="text-xs text-zinc-400 font-mono">
                          Ví dụ: 125.450.000 · 1.000.005 · 1,250,000.50
                        </p>
                      </div>
                    ) : (
                      <div className="min-h-[120px] flex-1 flex items-center justify-center text-center">
                        <p className="text-sm font-medium text-red-300">
                          Kiểm tra lại định dạng số ở ô nhập phía trên.
                        </p>
                      </div>
                    )}
                  </div>
                </section>
              </div>

              {/* Right Column (5 cols): Streamlined 4-Tab Formatting Inspector */}
              <div
                className={`lg:col-span-5 min-h-0 flex-col overflow-hidden ${
                  mobilePane === 'options' ? 'flex flex-1' : 'hidden lg:flex'
                }`}
              >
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

      <InvoicePreviewModal
        open={invoiceModalOpen}
        onClose={() => {
          playClearPop();
          setInvoiceModalOpen(false);
        }}
        result={result}
        options={options}
        onCopy={handleCopyResult}
        copied={copiedMain}
      />

      <footer className="shrink-0 border-t border-white/[0.08] bg-white/[0.02] backdrop-blur-xl">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-5 py-1.5 flex items-center justify-between gap-2 text-[11px] text-zinc-400">
          <span className="inline-flex items-center gap-1.5 truncate">
            <SlidersHorizontal className="w-3 h-3 text-zinc-300 shrink-0" weight="bold" aria-hidden="true" />
            <span className="truncate">Money Text Pro · Đọc số tiền hóa đơn &amp; chứng từ</span>
          </span>
          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden lg:inline font-mono">Độ chính xác tuyệt đối đến hàng tỷ tỷ (BigInt)</span>
            <span className="hidden lg:inline text-zinc-700" aria-hidden="true">·</span>
            <span>
              Tác giả:{' '}
              <a
                href="https://github.com/phuongphat1088/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-zinc-200 hover:text-white underline-offset-2 hover:underline transition-colors"
              >
                phuongphat1088
              </a>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
