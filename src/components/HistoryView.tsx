import { useMemo, useState } from 'react';
import { ArrowUpRight, Check, Clock, Copy, Trash2 } from 'lucide-react';
import type { HistoryEntry } from '../utils/history';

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
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Lịch sử chuyển đổi
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Tự động lưu cục bộ mỗi khi bạn sao chép hoặc nhấn lưu kết quả để tra cứu nhanh khi lập chứng từ.
          </p>
        </div>

        {entries.length > 0 && (
          <div className="flex items-center gap-3">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Tìm trong lịch sử"
              placeholder="Tìm số tiền hoặc chữ..."
              className="h-9 px-3 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
            />
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 bg-white border border-slate-300 hover:bg-red-50 hover:border-red-200 rounded-lg transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Xóa tất cả</span>
            </button>
          </div>
        )}
      </div>

      {entries.length === 0 ? (
        <section className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
          <Clock className="w-8 h-8 text-slate-300 mx-auto" aria-hidden="true" />
          <h2 className="text-base font-semibold text-slate-900">
            Chưa có bản ghi nào được lưu
          </h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Khi bạn sao chép kết quả hoặc nhấn lưu từ màn hình Chuyển đổi, số tiền cùng toàn bộ cấu hình đọc sẽ được lưu tại đây.
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={onGoConverter}
              className="px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
            >
              Mở bộ chuyển đổi
            </button>
          </div>
        </section>
      ) : (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="divide-y divide-slate-200">
            {filtered.map((entry) => (
              <div
                key={entry.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 hover:bg-slate-50/70 transition-colors"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                    <span className="font-mono text-base font-semibold tabular-nums text-slate-900">
                      {entry.formattedNumber} {entry.displayUnit}
                    </span>
                    <span className="text-xs text-slate-500">
                      {entry.presetLabel} · {formatTime(entry.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm text-slate-800 whitespace-pre-line leading-relaxed break-words">
                    {entry.outputText}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopy(entry.id, entry.outputText)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
                  >
                    {copiedId === entry.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                        <span>Đã chép</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Chép</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRestore(entry)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <span>Mở lại</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(entry.id)}
                    aria-label={`Xóa bản ghi ${entry.formattedNumber}`}
                    className="inline-flex items-center justify-center w-8 h-8 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
            {filtered.length === 0 && (
              <div className="p-8 text-center text-sm text-slate-500">
                Không có bản ghi nào phù hợp với từ khóa "{query}".
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
