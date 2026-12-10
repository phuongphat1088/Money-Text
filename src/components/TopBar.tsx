import { Check, Copy } from 'lucide-react';

export type AppView = 'converter' | 'batch' | 'history';

interface TopBarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  historyCount: number;
  canQuickCopy: boolean;
  copiedTop: boolean;
  onQuickCopy: () => void;
}

export function TopBar({
  activeView,
  onSelectView,
  historyCount,
  canQuickCopy,
  copiedTop,
  onQuickCopy,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3 md:gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectView('converter');
          }}
          className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 rounded"
        >
          MoneyText
        </a>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav
          aria-label="Điều hướng chính"
          className="flex items-center gap-3.5 sm:gap-7 text-[13px] sm:text-sm font-medium"
        >
          <button
            type="button"
            onClick={() => onSelectView('converter')}
            aria-current={activeView === 'converter' ? 'page' : undefined}
            className={`py-4 sm:py-5 border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
              activeView === 'converter'
                ? 'border-teal-700 text-slate-900 font-semibold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Chuyển đổi
          </button>
          <button
            type="button"
            onClick={() => onSelectView('batch')}
            aria-current={activeView === 'batch' ? 'page' : undefined}
            className={`py-4 sm:py-5 border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
              activeView === 'batch'
                ? 'border-teal-700 text-slate-900 font-semibold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Hàng loạt
          </button>
          <button
            type="button"
            onClick={() => onSelectView('history')}
            aria-current={activeView === 'history' ? 'page' : undefined}
            className={`py-4 sm:py-5 border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
              activeView === 'history'
                ? 'border-teal-700 text-slate-900 font-semibold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Lịch sử{historyCount > 0 ? ` (${historyCount})` : ''}
          </button>
        </nav>

        {/* Zone 3: Single Primary Action (desktop & tablet; mobile uses the in-page primary CTA) */}
        <div className="hidden sm:block shrink-0">
          {activeView === 'converter' ? (
            <button
              type="button"
              onClick={onQuickCopy}
              disabled={!canQuickCopy}
              className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                copiedTop
                  ? 'bg-emerald-700 text-white'
                  : canQuickCopy
                  ? 'bg-teal-700 text-white hover:bg-teal-800'
                  : 'bg-slate-200 text-slate-500 cursor-not-allowed'
              }`}
            >
              {copiedTop ? (
                <>
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Đã sao chép</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Sao chép kết quả</span>
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSelectView('converter')}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              Về bộ chuyển đổi
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
