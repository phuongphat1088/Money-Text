import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  DownloadSimple,
  MagnifyingGlass,
  Table,
  Trash,
} from '@phosphor-icons/react';
import {
  convertBatchAmounts,
  type CurrencyFormatOptions,
} from '../utils/vnCurrency';
import { playClearPop, playCopySuccess, playOptionClick } from '../utils/sfx';

interface BatchConverterViewProps {
  options: CurrencyFormatOptions;
  activePresetLabel: string;
}

const DEFAULT_BATCH_SAMPLE = `125.450.000
1.000.005
48.750.000
1.250.500.750.000
-15.750.000
24.104,50`;

export function BatchConverterView({
  options,
  activePresetLabel,
}: BatchConverterViewProps) {
  const [rawText, setRawText] = useState(DEFAULT_BATCH_SAMPLE);
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedAll, setCopiedAll] = useState(false);
  const [copiedLine, setCopiedLine] = useState<number | null>(null);

  const rows = useMemo(
    () => convertBatchAmounts(rawText, options),
    [rawText, options]
  );

  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.rawInput.toLowerCase().includes(q) ||
        r.result.outputText.toLowerCase().includes(q)
    );
  }, [rows, searchTerm]);

  const validCount = rows.filter((r) => r.result.status === 'ok').length;
  const invalidCount = rows.length - validCount;

  const handleCopyColumn = async () => {
    const columnText = rows
      .map((r) =>
        r.result.status === 'ok'
          ? r.result.outputText.replace(/\n/g, ' | ')
          : '[Lỗi định dạng]'
      )
      .join('\n');
    if (!columnText) return;
    try {
      await navigator.clipboard.writeText(columnText);
      playCopySuccess();
      setCopiedAll(true);
      window.setTimeout(() => setCopiedAll(false), 1800);
    } catch {
      // Clipboard fallback unavailable
    }
  };

  const handleCopyRow = async (lineNumber: number, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      playCopySuccess();
      setCopiedLine(lineNumber);
      window.setTimeout(() => setCopiedLine(null), 1500);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleExportCsv = () => {
    if (rows.length === 0) return;
    const csvEscape = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const header = ['STT', 'Số đầu vào', 'Số chuẩn hóa', 'Đơn vị', 'Bằng chữ'];
    const lines = [
      header.map(csvEscape).join(','),
      ...rows.map((r, i) =>
        [
          String(i + 1),
          r.rawInput,
          r.result.status === 'ok' ? r.result.formattedNumber : '',
          r.result.status === 'ok' ? r.result.displayUnit : '',
          r.result.status === 'ok'
            ? r.result.outputText
            : r.result.error || 'Lỗi',
        ]
          .map(csvEscape)
          .join(',')
      ),
    ];
    const bom = '\uFEFF';
    const blob = new Blob([bom + lines.join('\r\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'money-text-pro-hang-loat.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3 overflow-hidden">
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white truncate">
            Chuyển đổi hàng loạt (Excel / Bảng kê)
          </h1>
          <p className="text-xs text-zinc-400 truncate">
            Mỗi dòng một số · Cấu hình:{' '}
            <span className="font-semibold text-zinc-100">{activePresetLabel}</span>
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyColumn}
            disabled={rows.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 h-9 text-xs sm:text-sm font-semibold glass-cta disabled:opacity-40 rounded-lg transition-all active:scale-[0.98] whitespace-nowrap"
          >
            {copiedAll ? (
              <>
                <Check className="w-4 h-4" weight="bold" aria-hidden="true" />
                <span>Đã chép cột chữ</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" weight="bold" aria-hidden="true" />
                <span>Chép cột chữ</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              playOptionClick();
              handleExportCsv();
            }}
            disabled={rows.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 h-9 text-xs sm:text-sm font-medium text-zinc-100 glass-key disabled:opacity-40 rounded-lg transition-all active:scale-[0.98] whitespace-nowrap"
          >
            <DownloadSimple className="w-4 h-4 text-zinc-200" weight="bold" aria-hidden="true" />
            <span>Xuất CSV</span>
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 overflow-hidden">
        {/* Input column */}
        <section className="lg:col-span-4 min-h-0 flex flex-col glass-panel rounded-2xl overflow-hidden">
          <div className="shrink-0 px-3.5 py-2.5 border-b border-white/[0.09] flex items-center justify-between gap-2">
            <label
              htmlFor="batch-input-textarea"
              className="text-xs sm:text-sm font-semibold text-white"
            >
              Danh sách số tiền
            </label>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  playOptionClick();
                  setRawText(DEFAULT_BATCH_SAMPLE);
                }}
                className="px-2 py-1 text-[11px] font-medium text-zinc-400 hover:text-white hover:bg-white/[0.08] rounded-md transition-colors"
              >
                Nạp mẫu
              </button>
              <button
                type="button"
                onClick={() => {
                  playClearPop();
                  setRawText('');
                }}
                disabled={!rawText}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-zinc-400 hover:text-red-300 hover:bg-red-950/35 disabled:opacity-40 rounded-md transition-colors"
              >
                <Trash className="w-3.5 h-3.5" weight="regular" aria-hidden="true" />
                <span>Xóa</span>
              </button>
            </div>
          </div>
          <div className="flex-1 min-h-0 p-3 flex flex-col gap-2 overflow-hidden">
            <textarea
              id="batch-input-textarea"
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={'125.450.000\n1,500,000\n2 500 000'}
              className="flex-1 min-h-0 w-full p-3 font-mono text-xs sm:text-sm tabular-nums text-white glass-well rounded-xl focus:outline-none focus:border-white/35 focus:ring-2 focus:ring-white/15 resize-none placeholder:text-zinc-600"
            />
            <div className="shrink-0 flex items-center justify-between text-[11px] text-zinc-400">
              <span className="font-mono">
                {rows.length} dòng ·{' '}
                <span className="text-zinc-100">{validCount} hợp lệ</span>
                {invalidCount > 0 ? (
                  <span className="text-red-300"> · {invalidCount} lỗi</span>
                ) : null}
              </span>
              <span className="hidden sm:inline">Chấm, phẩy, khoảng trắng</span>
            </div>
          </div>
        </section>

        {/* Results table */}
        <section className="lg:col-span-8 min-h-0 flex flex-col glass-panel rounded-2xl overflow-hidden">
          <div className="shrink-0 px-3.5 py-2 border-b border-white/[0.09] flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs sm:text-sm font-semibold text-white">
              Bảng kết quả quy đổi
            </h2>
            <div className="relative w-44 sm:w-56">
              <MagnifyingGlass
                className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                weight="bold"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                aria-label="Lọc kết quả trong bảng"
                placeholder="Tìm số hoặc chữ..."
                className="w-full h-8 pl-8 pr-2.5 text-xs text-white glass-well rounded-lg focus:outline-none focus:border-white/35 placeholder:text-zinc-500"
              />
            </div>
          </div>

          {rows.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-2.5">
              <Table
                className="w-8 h-8 text-zinc-600"
                weight="regular"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-zinc-100">
                Chưa có số liệu để chuyển đổi
              </p>
              <button
                type="button"
                onClick={() => {
                  playOptionClick();
                  setRawText(DEFAULT_BATCH_SAMPLE);
                }}
                className="px-3.5 py-1.5 text-xs font-semibold text-white glass-key rounded-lg transition-all"
              >
                Nạp 6 số tiền mẫu
              </button>
            </div>
          ) : (
            <div className="flex-1 min-h-0 overflow-auto">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 z-10">
                  <tr className="border-b border-white/[0.09] bg-[#121419]/95 backdrop-blur-md text-xs font-semibold text-zinc-400">
                    <th className="py-2 px-3 w-10">#</th>
                    <th className="py-2 px-3 text-right whitespace-nowrap">
                      Số tiền
                    </th>
                    <th className="py-2 px-3">Đọc bằng chữ</th>
                    <th className="py-2 px-3 w-14 text-right">Chép</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-xs sm:text-sm">
                  {filteredRows.map((row, idx) => (
                    <tr
                      key={`${row.lineNumber}-${row.rawInput}`}
                      className="hover:bg-white/[0.04] transition-colors"
                    >
                      <td className="py-2.5 px-3 text-xs font-mono text-zinc-500 tabular-nums align-top">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs sm:text-sm tabular-nums text-zinc-200 whitespace-nowrap align-top">
                        {row.result.status === 'ok'
                          ? row.result.formattedNumber
                          : row.rawInput}
                      </td>
                      <td className="py-2.5 px-3 align-top">
                        {row.result.status === 'ok' ? (
                          <span className="text-white whitespace-pre-line leading-snug">
                            {row.result.outputText}
                          </span>
                        ) : (
                          <span className="text-xs font-medium text-red-300">
                            Lỗi: {row.result.error}
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-3 text-right align-top">
                        {row.result.status === 'ok' && (
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyRow(row.lineNumber, row.result.outputText)
                            }
                            aria-label={`Sao chép dòng ${idx + 1}`}
                            className="inline-flex items-center justify-center w-7 h-7 text-zinc-400 hover:text-white hover:bg-white/10 rounded-md transition-colors"
                          >
                            {copiedLine === row.lineNumber ? (
                              <Check className="w-3.5 h-3.5 text-white" weight="bold" aria-hidden="true" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" weight="regular" aria-hidden="true" />
                            )}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {filteredRows.length === 0 && (
                    <tr>
                      <td
                        colSpan={4}
                        className="py-8 text-center text-xs sm:text-sm text-zinc-400"
                      >
                        Không tìm thấy dòng nào khớp với &ldquo;{searchTerm}&rdquo;.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
