import { useState } from 'react';
import type { ConversionResult, CurrencyFormatOptions } from '../utils/vnCurrency';

type DocumentTemplateType = 'vat_invoice' | 'cash_receipt' | 'bank_check';

interface InvoicePreviewProps {
  result: ConversionResult;
  options: CurrencyFormatOptions;
}

export function InvoicePreview({ result, options }: InvoicePreviewProps) {
  const [docType, setDocType] = useState<DocumentTemplateType>('vat_invoice');

  const displayNumber =
    result.status === 'ok' ? result.formattedNumber : '0';
  const displayUnit =
    result.status === 'ok' ? result.displayUnit : 'đồng';
  const wordsText =
    result.status === 'ok'
      ? result.coreText
      : 'Nhập số tiền để xem hiển thị trực tiếp trên mẫu chứng từ.';

  return (
    <section
      aria-labelledby="doc-preview-heading"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      <div className="px-4 sm:px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2.5">
        <h2
          id="doc-preview-heading"
          className="text-sm font-semibold text-slate-900"
        >
          Xem trước trên chứng từ
        </h2>

        <div
          role="tablist"
          aria-label="Mẫu chứng từ xem trước"
          className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
        >
          {(
            [
              { id: 'vat_invoice', label: 'Hóa đơn GTGT' },
              { id: 'cash_receipt', label: 'Phiếu thu' },
              { id: 'bank_check', label: 'Ủy nhiệm chi / Séc' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={docType === tab.id}
              onClick={() => setDocType(tab.id)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-teal-700 ${
                docType === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 sm:p-5 bg-slate-50/60">
        {docType === 'vat_invoice' && (
          <div className="bg-white border border-slate-300/90 rounded-lg p-4 sm:p-5 font-serif text-slate-900">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2.5 border-b border-slate-200">
              <div>
                <p className="text-sm sm:text-base font-semibold tracking-tight text-slate-900">
                  HÓA ĐƠN GIÁ TRỊ GIA TĂNG
                </p>
                <p className="text-xs text-slate-500 font-sans mt-0.5">
                  Mẫu số: 01GTKT0/001 · Ký hiệu: 1C26TAA
                </p>
              </div>
              <p className="text-xs text-slate-500 font-sans tabular-nums">
                Ngày 08 tháng 12 năm 2026
              </p>
            </div>

            <div className="py-2.5 border-b border-slate-200 text-sm">
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-slate-600">
                  Tổng cộng tiền thanh toán:
                </span>
                <span className="font-mono font-semibold text-base tabular-nums text-slate-900">
                  {displayNumber}{' '}
                  <span className="font-sans text-xs font-medium text-slate-600">
                    {displayUnit}
                  </span>
                </span>
              </div>
            </div>

            <div className="pt-2.5 text-sm leading-relaxed">
              <span className="text-slate-600">Số tiền viết bằng chữ: </span>
              <span
                className={`font-semibold ${
                  result.status === 'ok'
                    ? 'text-slate-950 italic'
                    : 'text-slate-400 font-normal'
                }`}
              >
                {wordsText}
              </span>
            </div>
          </div>
        )}

        {docType === 'cash_receipt' && (
          <div className="bg-white border border-slate-300/90 rounded-lg p-5 font-serif text-slate-900">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-slate-200">
              <div>
                <p className="text-base font-semibold tracking-tight text-slate-900">
                  PHIẾU THU TIỀN MẶT
                </p>
                <p className="text-xs text-slate-500 font-sans mt-0.5">
                  Mẫu số 01-TT · Quyển số: 04 · Số: PT-2026/118
                </p>
              </div>
              <p className="text-xs text-slate-500 font-sans tabular-nums">
                Nợ 1111 · Có 131
              </p>
            </div>

            <div className="pt-3.5 space-y-2.5 text-sm">
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="text-slate-600">Số tiền:</span>
                <span className="font-mono font-semibold text-base tabular-nums text-slate-900">
                  {displayNumber} {displayUnit}
                </span>
              </div>
              <div className="leading-relaxed">
                <span className="text-slate-600">Viết bằng chữ: </span>
                <span
                  className={`font-semibold ${
                    result.status === 'ok'
                      ? 'text-slate-950 underline decoration-dotted decoration-slate-400 underline-offset-4'
                      : 'text-slate-400 font-normal'
                  }`}
                >
                  {wordsText}
                </span>
              </div>
              <div className="pt-2 flex items-center justify-between text-xs text-slate-500 font-sans">
                <span>Người nộp tiền (Ký, họ tên)</span>
                <span>Thủ quỹ (Ký, họ tên)</span>
                <span>Kế toán trưởng</span>
              </div>
            </div>
          </div>
        )}

        {docType === 'bank_check' && (
          <div className="bg-white border border-slate-300/90 rounded-lg p-5 text-slate-900">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-slate-200">
              <div>
                <p className="text-sm font-bold tracking-wide text-slate-900">
                  ỦY NHIỆM CHI · LỆNH CHUYỂN TIỀN
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Đơn vị tiền tệ: {options.currency === 'custom' ? displayUnit : options.currency}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500">Số tiền bằng số</p>
                <p className="font-mono font-semibold text-base tabular-nums text-slate-900">
                  {displayNumber} {displayUnit}
                </p>
              </div>
            </div>

            <div className="pt-3.5 space-y-1.5">
              <p className="text-xs font-medium text-slate-500">
                Số tiền bằng chữ (chống sửa chữa)
              </p>
              <p
                className={`text-sm font-mono leading-relaxed break-words p-3 bg-slate-50 border border-slate-200 rounded-md ${
                  result.status === 'ok' ? 'text-slate-950 font-medium' : 'text-slate-400'
                }`}
              >
                {wordsText}
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
