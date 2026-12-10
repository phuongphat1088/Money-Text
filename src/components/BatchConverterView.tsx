import { useMemo, useState } from 'react';
import { Check, Copy, Download, FileSpreadsheet, Trash2 } from 'lucide-react';
import {
  convertBatchAmounts,
  type CurrencyFormatOptions,
} from '../utils/vnCurrency';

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
      setCopiedAll(true);
      window.setTimeout(() => setCopiedAll(false), 1800);
    } catch {
      // Clipboard fallback unavailable
    }
  };

  const handleCopyRow = async (lineNumber: number, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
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
    link.download = 'moneytext-hang-loat.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Chuyển đổi hàng loạt (Excel / Bảng kê)
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Dán cột số tiền từ Excel, MISA hoặc Fast Accounting (mỗi dòng một số). Đang áp dụng cấu hình: <span className="font-semibold text-slate-900">{activePresetLabel}</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyColumn}
            disabled={rows.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-200 disabled:text-slate-500 rounded-lg transition-colors whitespace-nowrap"
          >
            {copiedAll ? (
              <>
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>Đã chép cột chữ</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" aria-hidden="true" />
                <span>Chép cột chữ (dán Excel)</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={rows.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Xuất CSV</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Input column */}
        <section className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
            <label
              htmlFor="batch-input-textarea"
              className="text-sm font-semibold text-slate-900"
            >
              Danh sách số tiền
            </label>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setRawText(DEFAULT_BATCH_SAMPLE)}
                className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
              >
                Nạp mẫu
              </button>
              <button
                type="button"
                onClick={() => setRawText('')}
                disabled={!rawText}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 disabled:opacity-40 rounded-md transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Xóa</span>
              </button>
            </div>
          </div>
          <div className="p-4">
            <textarea
              id="batch-input-textarea"
              rows={12}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={'125.450.000\n1,500,000\n2 500 000'}
              className="w-full p-3 font-mono text-sm tabular-nums text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15 resize-y"
            />
            <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500">
              <span>
                {rows.length} dòng · {validCount} hợp lệ
                {invalidCount > 0 ? ` · ${invalidCount} lỗi` : ''}
              </span>
              <span>Hỗ trợ dấu chấm, phẩy, khoảng trắng</span>
            </div>
          </div>
        </section>

        {/* Results table */}
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Bảng kết quả quy đổi
            </h2>
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Lọc kết quả trong bảng"
              placeholder="Tìm số hoặc chữ..."
              className="w-full sm:w-56 h-9 px-3 text-xs text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-teal-700"
            />
          </div>

          {rows.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <FileSpreadsheet
                className="w-8 h-8 text-slate-300 mx-auto"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-slate-700">
                Chưa có số liệu để chuyển đổi
              </p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Dán cột số tiền từ Excel vào khung bên trái hoặc nhấn nút bên dưới để nạp bộ số mẫu.
              </p>
              <button
                type="button"
                onClick={() => setRawText(DEFAULT_BATCH_SAMPLE)}
                className="px-4 py-2 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors"
              >
                Nạp 6 số tiền mẫu
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-4 w-12">#</th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">
                      Số tiền
                    </th>
                    <th className="py-2.5 px-4">Đọc bằng chữ</th>
                    <th className="py-2.5 px-4 w-20 text-right">Chép</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredRows.map((row, idx) => (
                    <tr
                      key={`${row.lineNumber}-${row.rawInput}`}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3 px-4 text-xs text-slate-400 tabular-nums align-top">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs sm:text-sm tabular-nums text-slate-900 whitespace-nowrap align-top">
                        {row.result.status === 'ok'
                          ? row.result.formattedNumber
                          : row.rawInput}
                      </td>
                      <td className="py-3 px-4 align-top">
                        {row.result.status === 'ok' ? (
                          <span className="text-slate-800 whitespace-pre-line leading-relaxed">
                            {row.result.outputText}
                          </span>
                        ) : (
                          <span className="text-xs font-medium text-red-700">
                            Lỗi: {row.result.error}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right align-top">
                        {row.result.status === 'ok' && (
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyRow(row.lineNumber, row.result.outputText)
                            }
                            aria-label={`Sao chép dòng ${idx + 1}`}
                            className="inline-flex items-center justify-center w-8 h-8 text-slate-500 hover:text-teal-800 hover:bg-teal-50 rounded-md transition-colors"
                          >
                            {copiedLine === row.lineNumber ? (
                              <Check className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                            ) : (
                              <Copy className="w-4 h-4" aria-hidden="true" />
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
                        className="py-8 text-center text-sm text-slate-500"
                      >
                        Không tìm thấy dòng nào khớp với "{searchTerm}".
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
