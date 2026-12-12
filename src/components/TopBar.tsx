import {
  ArrowLeft,
  Check,
  Coins,
  Copy,
  SpeakerSimpleHigh,
  SpeakerSimpleSlash,
} from '@phosphor-icons/react';

export type AppView = 'converter' | 'batch' | 'history';

interface TopBarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  historyCount: number;
  canQuickCopy: boolean;
  copiedTop: boolean;
  onQuickCopy: () => void;
  sfxEnabled: boolean;
  onToggleSfx: () => void;
}

export function TopBar({
  activeView,
  onSelectView,
  historyCount,
  canQuickCopy,
  copiedTop,
  onQuickCopy,
  sfxEnabled,
  onToggleSfx,
}: TopBarProps) {
  return (
    <header className="shrink-0 z-20 bg-white/[0.03] backdrop-blur-2xl border-b border-white/[0.09]">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-5 h-12 flex items-center justify-between gap-2 md:gap-6">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectView('converter');
          }}
          className="inline-flex items-center gap-2 text-sm sm:text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70 rounded-lg"
        >
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg glass-key text-white">
            <Coins className="w-4 h-4" weight="bold" aria-hidden="true" />
          </span>
          <span className="inline-flex items-center gap-1">
            <span>Money Text</span>
            <span className="text-zinc-400 font-semibold">Pro</span>
          </span>
        </a>

        {/* Zone 2: Single-Line Navigation Links */}
        <nav
          aria-label="Điều hướng chính"
          className="flex items-center gap-3 sm:gap-6 text-xs sm:text-sm font-medium h-full"
        >
          <button
            type="button"
            onClick={() => onSelectView('converter')}
            aria-current={activeView === 'converter' ? 'page' : undefined}
            className={`h-full inline-flex items-center border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70 ${
              activeView === 'converter'
                ? 'border-white text-white font-semibold'
                : 'border-transparent text-zinc-400 hover:text-zinc-100'
            }`}
          >
            Chuyển đổi
          </button>
          <button
            type="button"
            onClick={() => onSelectView('batch')}
            aria-current={activeView === 'batch' ? 'page' : undefined}
            className={`h-full inline-flex items-center border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70 ${
              activeView === 'batch'
                ? 'border-white text-white font-semibold'
                : 'border-transparent text-zinc-400 hover:text-zinc-100'
            }`}
          >
            Hàng loạt
          </button>
          <button
            type="button"
            onClick={() => onSelectView('history')}
            aria-current={activeView === 'history' ? 'page' : undefined}
            className={`h-full inline-flex items-center gap-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70 ${
              activeView === 'history'
                ? 'border-white text-white font-semibold'
                : 'border-transparent text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <span>Lịch sử</span>
            {historyCount > 0 && (
              <span className="px-1.5 py-0.5 text-[10px] font-mono tabular-nums rounded bg-white/10 text-zinc-200 border border-white/15">
                {historyCount}
              </span>
            )}
          </button>
        </nav>

        {/* Zone 3: Sound Toggle + Primary CTA */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleSfx}
            aria-pressed={sfxEnabled}
            title={sfxEnabled ? 'Tắt hiệu ứng âm thanh' : 'Bật hiệu ứng âm thanh'}
            aria-label={sfxEnabled ? 'Tắt hiệu ứng âm thanh' : 'Bật hiệu ứng âm thanh'}
            className={`inline-flex items-center justify-center w-8 h-8 rounded-lg transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70 ${
              sfxEnabled
                ? 'glass-key text-white'
                : 'bg-white/[0.03] border border-white/[0.08] text-zinc-500 hover:text-zinc-300'
            }`}
          >
            {sfxEnabled ? (
              <SpeakerSimpleHigh className="w-4 h-4" weight="bold" aria-hidden="true" />
            ) : (
              <SpeakerSimpleSlash className="w-4 h-4" weight="regular" aria-hidden="true" />
            )}
          </button>

          <div className="hidden sm:block">
            {activeView === 'converter' ? (
              <button
                type="button"
                onClick={onQuickCopy}
                disabled={!canQuickCopy}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-all active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70 ${
                  copiedTop
                    ? 'bg-white text-zinc-950 border border-white'
                    : canQuickCopy
                    ? 'glass-cta'
                    : 'bg-white/[0.04] text-zinc-500 border border-white/[0.08] cursor-not-allowed'
                }`}
              >
                {copiedTop ? (
                  <>
                    <Check className="w-3.5 h-3.5 shrink-0" weight="bold" aria-hidden="true" />
                    <span>Đã sao chép</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 shrink-0" weight="bold" aria-hidden="true" />
                    <span>Sao chép kết quả</span>
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSelectView('converter')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs sm:text-sm font-medium text-zinc-100 glass-key rounded-lg transition-all active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70"
              >
                <ArrowLeft className="w-3.5 h-3.5 shrink-0" weight="regular" aria-hidden="true" />
                <span>Về bộ chuyển đổi</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
