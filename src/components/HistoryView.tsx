import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ClockCounterClockwise,
  Copy,
  MagnifyingGlass,
  Trash,
} from '@phosphor-icons/react';
import type { HistoryEntry } from '../utils/history';
import { playClearPop, playCopySuccess, playOptionClick } from '../utils/sfx';

interface HistoryViewProps {
  entries: HistoryEntry[];
  onRestore: (entry: HistoryEntry) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
  onGoConverter: () => void;
}

function formatTime(ts: number): string {
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
    }).format(new Date(ts));
  } catch {
    return '';
  }
}

export function HistoryView({
  entries,
  onRestore,
  onDelete,
  onClearAll,
  onGoConverter,
}: HistoryViewProps) {
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      (e) =>
        e.formattedNumber.toLowerCase().includes(q) ||
        e.outputText.toLowerCase().includes(q) ||
        e.presetLabel.toLowerCase().includes(q)
    );
  }, [entries, query]);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      playCopySuccess();
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3 overflow-hidden">
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white truncate">
            Lịch sử chuyển đổi
          </h1>
          <p className="text-xs text-zinc-400 truncate">
            Tự động lưu cục bộ mỗi khi bạn sao chép hoặc nhấn lưu kết quả.
          </p>
        </div>

        {entries.length > 0 && (
          <div className="flex items-center gap-2 shrink-0">
            <div className="relative">
              <MagnifyingGlass
                className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                weight="bold"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Tìm trong lịch sử"
                placeholder="Tìm số tiền hoặc chữ..."
                className="h-8 w-44 sm:w-56 pl-8 pr-2.5 text-xs text-white glass-well rounded-lg focus:outline-none focus:border-white/35 placeholder:text-zinc-500"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                playClearPop();
                onClearAll();
              }}
              className="inline-flex items-center gap-1.5 px-3 h-8 text-xs font-medium text-red-300 glass-key hover:bg-red-950/40 hover:border-red-400/40 rounded-lg transition-colors whitespace-nowrap"
            >
              <Trash className="w-3.5 h-3.5" weight="regular" aria-hidden="true" />
              <span>Xóa tất cả</span>
            </button>
          </div>
        )}
      </div>

      {entries.length === 0 ? (
        <section className="flex-1 min-h-0 flex flex-col items-center justify-center glass-panel rounded-2xl p-8 text-center space-y-3">
          <ClockCounterClockwise
            className="w-9 h-9 text-zinc-500"
            weight="regular"
            aria-hidden="true"
          />
          <h2 className="text-base font-semibold text-white">
            Chưa có bản ghi nào được lưu
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 max-w-md">
            Khi bạn sao chép kết quả hoặc nhấn lưu từ màn hình Chuyển đổi, số tiền cùng toàn bộ cấu hình đọc sẽ được lưu tại đây.
          </p>
          <button
            type="button"
            onClick={() => {
              playOptionClick();
              onGoConverter();
            }}
            className="px-4 py-2 text-xs sm:text-sm font-semibold glass-cta rounded-lg transition-all active:scale-[0.98]"
          >
            Mở bộ chuyển đổi
          </button>
        </section>
      ) : (
        <section className="flex-1 min-h-0 flex flex-col glass-panel rounded-2xl overflow-hidden">
          <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-white/[0.07]">
            {filtered.map((entry) => (
              <div
                key={entry.id}
                className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.04] transition-colors"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                    <span className="font-mono text-sm sm:text-base font-semibold tabular-nums text-white">
                      {entry.formattedNumber} {entry.displayUnit}
                    </span>
                    <span className="text-[11px] text-zinc-400">
                      {entry.presetLabel} · {formatTime(entry.createdAt)}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-zinc-200 whitespace-pre-line leading-snug break-words">
                    {entry.outputText}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopy(entry.id, entry.outputText)}
                    className="inline-flex items-center gap-1.5 px-2.5 h-8 text-xs font-medium text-zinc-100 glass-key rounded-lg transition-all whitespace-nowrap"
                  >
                    {copiedId === entry.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-white" weight="bold" aria-hidden="true" />
                        <span className="text-white">Đã chép</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-zinc-400" weight="regular" aria-hidden="true" />
                        <span>Chép</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playOptionClick();
                      onRestore(entry);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 h-8 text-xs font-semibold text-white bg-white/15 border border-white/25 hover:bg-white/22 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <span>Mở lại</span>
                    <ArrowUpRight className="w-3.5 h-3.5" weight="bold" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playClearPop();
                      onDelete(entry.id);
                    }}
                    aria-label={`Xóa bản ghi ${entry.formattedNumber}`}
                    className="inline-flex items-center justify-center w-8 h-8 text-zinc-400 hover:text-red-300 hover:bg-red-950/40 rounded-lg transition-colors"
                  >
                    <Trash className="w-4 h-4" weight="regular" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
            {filtered.length === 0 && (
              <div className="p-8 text-center text-xs sm:text-sm text-zinc-400">
                Không có bản ghi nào phù hợp với từ khóa &ldquo;{query}&rdquo;.
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
