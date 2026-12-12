import { useEffect, useState } from 'react';
import { Bank, Check, Copy, FileText, Receipt, X } from '@phosphor-icons/react';
import type { ConversionResult, CurrencyFormatOptions } from '../utils/vnCurrency';
import { playOptionClick } from '../utils/sfx';

type DocTemplate = 'invoice' | 'receipt' | 'bank';

interface InvoicePreviewModalProps {
  open: boolean;
  onClose: () => void;
  result: ConversionResult;
  options: CurrencyFormatOptions;
  onCopy: () => void;
  copied: boolean;
}

const TEMPLATES: { id: DocTemplate; label: string }[] = [
  { id: 'invoice', label: 'Hóa đơn GTGT' },
  { id: 'receipt', label: 'Phiếu chi' },
  { id: 'bank', label: 'Ủy nhiệm chi' },
];

export function InvoicePreviewModal({
  open,
  onClose,
  result,
  options,
  onCopy,
  copied,
}: InvoicePreviewModalProps) {
  const [template, setTemplate] = useState<DocTemplate>('invoice');

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isOk = result.status === 'ok';
  const todayStr = new Date().toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const docTitle =
    template === 'invoice'
      ? 'HÓA ĐƠN GIÁ TRỊ GIA TĂNG'
      : template === 'receipt'
      ? 'PHIẾU CHI TIỀN MẶT'
      : 'ỦY NHIỆM CHI CHUYỂN KHOẢN';

  const docSubtitle =
    template === 'invoice'
      ? 'Mẫu số: 1C26TYY · Ký hiệu: AA/26E'
      : template === 'receipt'
      ? 'Mẫu số 02-TT · Ban hành theo TT 200/2014/TT-BTC'
      : 'Chứng từ thanh toán qua hệ thống ngân hàng';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="invoice-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90dvh] flex flex-col bg-[#121419]/92 backdrop-blur-2xl border border-white/15 rounded-2xl shadow-[0_24px_64px_-12px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.14)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="shrink-0 px-4 sm:px-5 py-3 border-b border-white/[0.09] flex items-center justify-between gap-2 bg-white/[0.03]">
          <div className="flex items-center gap-2 min-w-0">
            <Receipt className="w-4 h-4 text-zinc-200 shrink-0" weight="bold" aria-hidden="true" />
            <h2
              id="invoice-modal-title"
              className="text-sm font-semibold text-white truncate"
            >
              Xem trước trên chứng từ hóa đơn
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ xem trước"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg glass-key text-zinc-300 hover:text-white transition-all"
          >
            <X className="w-4 h-4" weight="bold" aria-hidden="true" />
          </button>
        </div>

        {/* Template Switcher */}
        <div className="shrink-0 px-4 sm:px-5 pt-3 pb-2.5 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
          <div
            role="tablist"
            aria-label="Chọn mẫu chứng từ"
            className="inline-flex items-center gap-1 p-1 glass-well rounded-lg"
          >
            {TEMPLATES.map((item) => {
              const active = template === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    playOptionClick();
                    setTemplate(item.id);
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    active
                      ? 'bg-white/15 text-white font-semibold border border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.15)]'
                      : 'text-zinc-400 hover:text-zinc-100 border border-transparent'
                  }`}
                >
                  {item.id === 'invoice' && <Receipt className="w-3.5 h-3.5" aria-hidden="true" />}
                  {item.id === 'receipt' && <FileText className="w-3.5 h-3.5" aria-hidden="true" />}
                  {item.id === 'bank' && <Bank className="w-3.5 h-3.5" aria-hidden="true" />}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
          <span className="text-[11px] font-mono text-zinc-400">
            Ngày lập: {todayStr}
          </span>
        </div>

        {/* Document Preview Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5">
          {isOk ? (
            <div className="glass-well rounded-xl p-4 sm:p-5 space-y-4">
              <div className="text-center border-b border-dashed border-white/15 pb-3">
                <p className="text-sm sm:text-base font-bold tracking-wide text-white">
                  {docTitle}
                </p>
                <p className="text-[11px] text-zinc-400 mt-0.5">{docSubtitle}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-white/[0.04] border border-white/10">
                  <span className="block text-[11px] uppercase tracking-wider text-zinc-400">
                    Tổng tiền thanh toán (bằng số)
                  </span>
                  <span className="mt-1 block font-mono text-base sm:text-lg font-bold text-white tabular-nums break-all">
                    {result.formattedNumber} {result.displayUnit}
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-white/[0.04] border border-white/10">
                  <span className="block text-[11px] uppercase tracking-wider text-zinc-400">
                    Quy tắc định dạng
                  </span>
                  <span className="mt-1 block text-xs text-zinc-200">
                    {options.currency === 'VND' ? options.vndUnitStyle : options.currency} ·{' '}
                    {options.thousandUnit} · {options.zeroTenWord}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-zinc-400">
                    {result.magnitudeLabel} ({result.digitCount} chữ số)
                  </span>
                </div>
              </div>

              <div className="p-3.5 sm:p-4 rounded-xl bg-white/[0.05] border border-white/18">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-300 mb-1.5">
                  Số tiền viết bằng chữ
                </span>
                <p className="text-sm sm:text-base font-serif italic text-white leading-relaxed whitespace-pre-line break-words select-all">
                  {result.outputText}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 text-center text-[11px] text-zinc-400">
                <div>
                  <p className="font-semibold text-zinc-200">Người lập phiếu</p>
                  <p className="italic text-[10px] mt-0.5">(Ký, họ tên)</p>
                </div>
                <div>
                  <p className="font-semibold text-zinc-200">Kế toán trưởng</p>
                  <p className="italic text-[10px] mt-0.5">(Ký, họ tên)</p>
                </div>
                <div>
                  <p className="font-semibold text-zinc-200">Thủ trưởng đơn vị</p>
                  <p className="italic text-[10px] mt-0.5">(Ký, đóng dấu)</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="py-10 text-center text-sm text-zinc-400">
              Nhập một số tiền hợp lệ để xem trước trên chứng từ.
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="shrink-0 px-4 sm:px-5 py-3 border-t border-white/[0.09] bg-white/[0.03] flex items-center justify-end gap-2">
          {isOk && (
            <button
              type="button"
              onClick={onCopy}
              className={`inline-flex items-center gap-1.5 px-3.5 h-9 text-xs sm:text-sm font-semibold rounded-lg transition-all active:scale-[0.98] ${
                copied ? 'bg-white text-zinc-950 border border-white' : 'glass-cta'
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4" weight="bold" aria-hidden="true" />
                  <span>Đã sao chép</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" weight="bold" aria-hidden="true" />
                  <span>Sao chép bằng chữ</span>
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 h-9 text-xs sm:text-sm font-medium text-zinc-100 glass-key rounded-lg transition-all active:scale-[0.98]"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
