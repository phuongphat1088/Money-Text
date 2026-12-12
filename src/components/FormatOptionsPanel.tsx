import { useState } from 'react';
import {
  ArrowCounterClockwise,
  CurrencyCircleDollar,
  ShieldCheck,
  SlidersHorizontal,
  TextAa,
} from '@phosphor-icons/react';
import {
  CURRENCY_META,
  type ClosingWord,
  type CurrencyCode,
  type CurrencyFormatOptions,
  type DecimalMode,
  type EndPunctuation,
  type FourWord,
  type GroupSeparator,
  type LetterCase,
  type NegativeWord,
  type OutputTemplate,
  type SecurityWrapper,
  type ThousandUnit,
  type UsdSubUnit,
  type VndUnitStyle,
  type ZeroGroupMode,
  type ZeroTenWord,
} from '../utils/vnCurrency';
import { playOptionClick } from '../utils/sfx';

type OptionTab = 'phonetics' | 'currency' | 'security' | 'display';

interface FormatOptionsPanelProps {
  options: CurrencyFormatOptions;
  onChange: (patch: Partial<CurrencyFormatOptions>) => void;
  onReset: () => void;
}

interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  hint?: string;
}

function SegmentedControl<T extends string>({
  id,
  label,
  value,
  items,
  columns = 2,
  onSelect,
}: {
  id: string;
  label: string;
  value: T;
  items: SegmentedOption<T>[];
  columns?: 2 | 3 | 4;
  onSelect: (val: T) => void;
}) {
  const gridCols =
    columns === 4
      ? 'grid-cols-2 sm:grid-cols-4'
      : columns === 3
      ? 'grid-cols-3'
      : 'grid-cols-2';

  return (
    <div className="space-y-1">
      <span id={id} className="block text-xs font-medium text-zinc-200">
        {label}
      </span>
      <div
        role="group"
        aria-labelledby={id}
        className={`grid ${gridCols} gap-1 p-1 glass-well rounded-lg`}
      >
        {items.map((item) => {
          const isActive = item.value === value;
          return (
            <button
              key={item.value}
              type="button"
              aria-pressed={isActive}
              onClick={() => {
                playOptionClick();
                onSelect(item.value);
              }}
              className={`min-h-[32px] px-2 py-1 text-xs font-medium rounded-md transition-all text-center leading-tight focus-visible:outline-2 focus-visible:outline-white/70 ${
                isActive
                  ? 'bg-white/15 text-white font-semibold ring-1 ring-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]'
                  : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06]'
              }`}
            >
              <span className="block truncate">{item.label}</span>
              {item.hint && (
                <span
                  className={`block text-[10px] font-normal truncate mt-0.5 ${
                    isActive ? 'text-zinc-300' : 'text-zinc-500'
                  }`}
                >
                  {item.hint}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const CUSTOM_UNIT_SUGGESTIONS = [
  { main: 'cổ phần', sub: 'phần lẻ' },
  { main: 'tấn', sub: 'kg' },
  { main: 'mét vuông', sub: 'cm²' },
  { main: 'chiếc', sub: 'phần' },
];

const TABS: { id: OptionTab; label: string }[] = [
  { id: 'phonetics', label: 'Biến âm' },
  { id: 'currency', label: 'Tiền tệ' },
  { id: 'security', label: 'Bảo mật' },
  { id: 'display', label: 'Hiển thị' },
];

function TabIcon({ id, active }: { id: OptionTab; active: boolean }) {
  const cls = `w-3.5 h-3.5 shrink-0 ${active ? 'text-white' : 'text-zinc-400'}`;
  const weight = active ? 'bold' : 'regular';
  switch (id) {
    case 'phonetics':
      return <SlidersHorizontal className={cls} weight={weight} aria-hidden="true" />;
    case 'currency':
      return <CurrencyCircleDollar className={cls} weight={weight} aria-hidden="true" />;
    case 'security':
      return <ShieldCheck className={cls} weight={weight} aria-hidden="true" />;
    case 'display':
      return <TextAa className={cls} weight={weight} aria-hidden="true" />;
  }
}

function summarizeOptions(options: CurrencyFormatOptions): string[] {
  const unit =
    options.currency === 'VND'
      ? options.vndUnitStyle
      : options.currency === 'custom'
      ? options.customMainUnit.trim() || 'tùy chỉnh'
      : options.currency;

  const closing =
    options.closingWord === 'chan'
      ? 'chẵn'
      : options.closingWord === 'dung'
      ? 'đúng'
      : null;

  const punct =
    options.endPunctuation === 'slash_dot'
      ? './.'
      : options.endPunctuation === 'dot'
      ? 'chấm (.)'
      : 'không dấu';

  const caseLabel =
    options.letterCase === 'upper'
      ? 'IN HOA'
      : options.letterCase === 'lower'
      ? 'chữ thường'
      : options.letterCase === 'title'
      ? 'Hoa Đầu Từ'
      : 'Câu chuẩn';

  return [
    options.thousandUnit,
    options.zeroTenWord,
    options.fourWord === 'auto' ? '4 tự động' : options.fourWord,
    options.zeroGroupMode === 'strict' ? 'rõ không trăm' : 'rút gọn',
    unit,
    closing,
    punct,
    caseLabel,
  ].filter((v): v is string => Boolean(v));
}

export function FormatOptionsPanel({
  options,
  onChange,
  onReset,
}: FormatOptionsPanelProps) {
  const [activeTab, setActiveTab] = useState<OptionTab>('phonetics');
  const [showAll, setShowAll] = useState(false);

  const isVisible = (tab: OptionTab) => showAll || activeTab === tab;
  const summaryParts = summarizeOptions(options);

  return (
    <aside
      aria-label="Tùy chỉnh định dạng đọc số"
      className="h-full min-h-0 flex flex-col glass-panel rounded-2xl overflow-hidden"
    >
      {/* Compact Header */}
      <div className="shrink-0 px-3.5 sm:px-4 py-2.5 border-b border-white/[0.09] flex items-center justify-between gap-2">
        <h2 className="text-xs sm:text-sm font-semibold text-white whitespace-nowrap">
          Tùy chỉnh định dạng
        </h2>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              playOptionClick();
              setShowAll((prev) => !prev);
            }}
            aria-pressed={showAll}
            className={`px-2 py-1 text-[11px] font-medium rounded-lg border transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white/70 ${
              showAll
                ? 'bg-white/15 border-white/25 text-white'
                : 'border-transparent text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06]'
            }`}
          >
            {showAll ? 'Gọn theo tab' : 'Xem tất cả'}
          </button>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-zinc-300 hover:text-white glass-key rounded-lg transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white/70"
          >
            <ArrowCounterClockwise className="w-3 h-3" weight="bold" aria-hidden="true" />
            <span>Mặc định</span>
          </button>
        </div>
      </div>

      {/* 4 Clean Equal Tabs (hidden when expanded to all) */}
      {!showAll && (
        <div
          role="tablist"
          aria-label="Nhóm tùy chọn định dạng"
          className="shrink-0 grid grid-cols-4 border-b border-white/[0.09] bg-black/25"
        >
          {TABS.map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  playOptionClick();
                  setActiveTab(tab.id);
                }}
                className={`inline-flex items-center justify-center gap-1 py-2 px-1.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-white/70 ${
                  selected
                    ? 'border-white bg-white/[0.07] text-white font-semibold'
                    : 'border-transparent text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]'
                }`}
              >
                <TabIcon id={tab.id} active={selected} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Scroll-safe interior: fits without scroll in tab mode on standard screens */}
      <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-white/[0.08]">
        {/* GROUP 1: Phonetics & Regional */}
        {isVisible('phonetics') && (
          <section className="p-3 sm:p-4 space-y-2.5" aria-labelledby="group-1-heading">
            {showAll ? (
              <h3 id="group-1-heading" className="text-[11px] font-semibold uppercase tracking-wider text-zinc-300">
                01. Biến âm &amp; Vùng miền
              </h3>
            ) : (
              <h3 id="group-1-heading" className="sr-only">
                Biến âm &amp; Vùng miền
              </h3>
            )}

            <SegmentedControl<ThousandUnit>
              id="opt-thousand-unit"
              label="Hàng nghìn"
              value={options.thousandUnit}
              onSelect={(thousandUnit) => onChange({ thousandUnit })}
              items={[
                { value: 'nghìn', label: 'nghìn', hint: 'Chuẩn nhà nước, Bắc' },
                { value: 'ngàn', label: 'ngàn', hint: 'Doanh nghiệp Nam' },
              ]}
            />

            <SegmentedControl<ZeroTenWord>
              id="opt-zero-ten"
              label="Từ đệm hàng chục = 0"
              value={options.zeroTenWord}
              onSelect={(zeroTenWord) => onChange({ zeroTenWord })}
              items={[
                { value: 'lẻ', label: 'lẻ', hint: 'Một trăm lẻ năm' },
                { value: 'linh', label: 'linh', hint: 'Một trăm linh năm' },
              ]}
            />

            <SegmentedControl<FourWord>
              id="opt-four-word"
              label="Số 4 ở hàng đơn vị"
              value={options.fourWord}
              columns={3}
              onSelect={(fourWord) => onChange({ fourWord })}
              items={[
                { value: 'bốn', label: 'bốn', hint: 'Hai mươi bốn' },
                { value: 'tư', label: 'tư', hint: 'Hai mươi tư' },
                { value: 'auto', label: 'Tự động', hint: '24 tư · 104 bốn' },
              ]}
            />

            <SegmentedControl<ZeroGroupMode>
              id="opt-zero-group"
              label="Lớp 000 ở giữa (VD: 1.000.005)"
              value={options.zeroGroupMode}
              onSelect={(zeroGroupMode) => onChange({ zeroGroupMode })}
              items={[
                { value: 'standard', label: 'Rút gọn', hint: 'Một triệu lẻ năm' },
                { value: 'strict', label: 'Đầy đủ', hint: '...không trăm lẻ năm' },
              ]}
            />
          </section>
        )}

        {/* GROUP 2: Currency & Decimals */}
        {isVisible('currency') && (
          <section className="p-3 sm:p-4 space-y-2.5" aria-labelledby="group-2-heading">
            {showAll ? (
              <h3 id="group-2-heading" className="text-[11px] font-semibold uppercase tracking-wider text-zinc-300">
                02. Tiền tệ &amp; Thập phân
              </h3>
            ) : (
              <h3 id="group-2-heading" className="sr-only">
                Tiền tệ &amp; Thập phân
              </h3>
            )}

            <div className="space-y-1">
              <label
                htmlFor="currency-select"
                className="block text-xs font-medium text-[#E2E8F0]"
              >
                Loại tiền tệ / Đơn vị đo
              </label>
              <select
                id="currency-select"
                value={options.currency}
                onChange={(e) =>
                  onChange({ currency: e.target.value as CurrencyCode })
                }
                className="w-full h-9 px-3 text-xs sm:text-sm text-white glass-well rounded-lg focus:outline-none focus:border-white/40 focus:ring-2 focus:ring-white/15"
              >
                {Object.values(CURRENCY_META).map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
                <option value="custom">Tùy chỉnh (Nhập đơn vị bất kỳ...)</option>
              </select>
            </div>

            {options.currency === 'VND' && (
              <SegmentedControl<VndUnitStyle>
                id="opt-vnd-style"
                label="Cách gọi đơn vị VNĐ"
                value={options.vndUnitStyle}
                onSelect={(vndUnitStyle) => onChange({ vndUnitStyle })}
                items={[
                  { value: 'đồng', label: 'đồng', hint: 'Phổ biến' },
                  { value: 'Việt Nam đồng', label: 'Việt Nam đồng', hint: 'Trang trọng' },
                ]}
              />
            )}

            {options.currency === 'USD' && (
              <SegmentedControl<UsdSubUnit>
                id="opt-usd-sub"
                label="Đơn vị phần lẻ của USD"
                value={options.usdSubUnit}
                onSelect={(usdSubUnit) => onChange({ usdSubUnit })}
                items={[
                  { value: 'cent', label: 'cent', hint: '...và năm mươi cent' },
                  { value: 'xu', label: 'xu', hint: '...và năm mươi xu' },
                ]}
              />
            )}

            {options.currency === 'custom' && (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label
                      htmlFor="custom-main-unit"
                      className="block text-[11px] font-medium text-[#94A3B8] mb-1"
                    >
                      Đơn vị chính
                    </label>
                    <input
                      id="custom-main-unit"
                      type="text"
                      value={options.customMainUnit}
                      onChange={(e) =>
                        onChange({ customMainUnit: e.target.value })
                      }
                      placeholder="VD: cổ phần, tấn"
                      className="w-full h-8 px-2.5 text-xs text-white glass-well rounded-lg focus:outline-none focus:border-white/40 placeholder:text-zinc-500"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="custom-sub-unit"
                      className="block text-[11px] font-medium text-[#94A3B8] mb-1"
                    >
                      Đơn vị phụ
                    </label>
                    <input
                      id="custom-sub-unit"
                      type="text"
                      value={options.customSubUnit}
                      onChange={(e) =>
                        onChange({ customSubUnit: e.target.value })
                      }
                      placeholder="VD: phần lẻ, kg"
                      className="w-full h-8 px-2.5 text-xs text-white glass-well rounded-lg focus:outline-none focus:border-white/40 placeholder:text-zinc-500"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1 text-[11px]">
                  <span className="text-[#94A3B8]">Gợi ý:</span>
                  {CUSTOM_UNIT_SUGGESTIONS.map((item) => (
                    <button
                      key={item.main}
                      type="button"
                      onClick={() =>
                        onChange({
                          customMainUnit: item.main,
                          customSubUnit: item.sub,
                        })
                      }
                      className="px-2 py-0.5 text-[11px] font-medium text-zinc-200 glass-key rounded transition-colors"
                    >
                      {item.main}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <SegmentedControl<DecimalMode>
              id="opt-decimal-mode"
              label="Phần thập phân"
              value={options.decimalMode}
              onSelect={(decimalMode) => onChange({ decimalMode })}
              items={[
                { value: 'ignore', label: 'Làm tròn / Bỏ qua', hint: 'Số nguyên' },
                { value: 'read_digits', label: 'Đọc sau phẩy', hint: '...phẩy hai lăm' },
                { value: 'read_unit', label: 'Đơn vị phụ', hint: '...và 50 xu' },
                { value: 'zero_sub_unit', label: 'Luôn ghi không xu', hint: 'Chứng từ cũ' },
              ]}
            />

            <SegmentedControl<NegativeWord>
              id="opt-negative-word"
              label="Tiền tố số âm"
              value={options.negativeWord}
              onSelect={(negativeWord) => onChange({ negativeWord })}
              items={[
                { value: 'âm', label: 'Âm...', hint: 'Âm mười lăm triệu' },
                { value: 'trừ', label: 'Trừ...', hint: 'Trừ mười lăm triệu' },
              ]}
            />
          </section>
        )}

        {/* GROUP 3: Punctuation & Anti-Tampering */}
        {isVisible('security') && (
          <section className="p-3 sm:p-4 space-y-2.5" aria-labelledby="group-3-heading">
            {showAll ? (
              <h3 id="group-3-heading" className="text-[11px] font-semibold uppercase tracking-wider text-zinc-300">
                03. Dấu ngắt &amp; Bảo mật
              </h3>
            ) : (
              <h3 id="group-3-heading" className="sr-only">
                Dấu ngắt &amp; Bảo mật
              </h3>
            )}

            <SegmentedControl<GroupSeparator>
              id="opt-group-sep"
              label="Dấu phẩy ngắt lớp"
              value={options.groupSeparator}
              onSelect={(groupSeparator) => onChange({ groupSeparator })}
              items={[
                { value: 'none', label: 'Viết liền mạch', hint: 'Một tỷ hai trăm triệu' },
                { value: 'comma', label: 'Ngắt dấu phẩy', hint: 'Một tỷ, hai trăm triệu' },
              ]}
            />

            <SegmentedControl<ClosingWord>
              id="opt-closing-word"
              label="Từ khóa chốt đơn vị"
              value={options.closingWord}
              columns={3}
              onSelect={(closingWord) => onChange({ closingWord })}
              items={[
                { value: 'none', label: 'Không', hint: '...đồng' },
                { value: 'chan', label: 'chẵn', hint: 'Tròn nghìn+' },
                { value: 'dung', label: 'đúng', hint: 'Biên nhận' },
              ]}
            />

            <SegmentedControl<EndPunctuation>
              id="opt-end-punct"
              label="Dấu kết câu"
              value={options.endPunctuation}
              columns={3}
              onSelect={(endPunctuation) => onChange({ endPunctuation })}
              items={[
                { value: 'dot', label: 'Chấm (.)', hint: 'NĐ 30/2020' },
                { value: 'slash_dot', label: 'Hành chính (./.)', hint: 'Truyền thống' },
                { value: 'none', label: 'Không dấu', hint: 'Giữa câu' },
              ]}
            />

            <div className="space-y-1">
              <label
                htmlFor="security-wrapper-select"
                className="block text-xs font-medium text-[#E2E8F0]"
              >
                Ký tự khóa chống sửa chữa
              </label>
              <select
                id="security-wrapper-select"
                value={options.securityWrapper}
                onChange={(e) =>
                  onChange({
                    securityWrapper: e.target.value as SecurityWrapper,
                  })
                }
                className="w-full h-9 px-3 text-xs sm:text-sm text-white glass-well rounded-lg focus:outline-none focus:border-white/40 focus:ring-2 focus:ring-white/15"
              >
                <option value="none">Không dùng ký tự khóa</option>
                <option value="trailing_slashes">
                  Khóa đuôi gạch chéo (...đồng. ///////)
                </option>
                <option value="trailing_dashes">
                  Khóa đuôi gạch ngang (...đồng. -------)
                </option>
                <option value="wrap_stars">
                  Kẹp dấu sao 2 đầu (*** ...đồng ***)
                </option>
                <option value="wrap_equals">
                  Kẹp dấu bằng 2 đầu (=== ...đồng ===)
                </option>
              </select>
            </div>
          </section>
        )}

        {/* GROUP 4: Formatting & Templates */}
        {isVisible('display') && (
          <section className="p-3 sm:p-4 space-y-2.5" aria-labelledby="group-4-heading">
            {showAll ? (
              <h3 id="group-4-heading" className="text-[11px] font-semibold uppercase tracking-wider text-zinc-300">
                04. Hiển thị &amp; Mẫu câu
              </h3>
            ) : (
              <h3 id="group-4-heading" className="sr-only">
                Hiển thị &amp; Mẫu câu
              </h3>
            )}

            <SegmentedControl<LetterCase>
              id="opt-letter-case"
              label="Kiểu viết hoa"
              value={options.letterCase}
              onSelect={(letterCase) => onChange({ letterCase })}
              items={[
                { value: 'sentence', label: 'Câu chuẩn', hint: 'Một trăm triệu' },
                { value: 'upper', label: 'IN HOA', hint: 'MỘT TRĂM TRIỆU' },
                { value: 'lower', label: 'viết thường', hint: 'một trăm triệu' },
                { value: 'title', label: 'Hoa Đầu Từ', hint: 'Một Trăm Triệu' },
              ]}
            />

            <SegmentedControl<OutputTemplate>
              id="opt-output-template"
              label="Mẫu câu xuất ra"
              value={options.outputTemplate}
              onSelect={(outputTemplate) => onChange({ outputTemplate })}
              items={[
                { value: 'text_only', label: 'Chỉ chuỗi chữ', hint: 'Dán ô hóa đơn' },
                { value: 'parentheses', label: 'Ngoặc đơn', hint: '(Bằng chữ: ...)' },
                { value: 'inline_pair', label: 'Cặp số + chữ', hint: '100.000 đ (...)' },
                { value: 'accounting_block', label: 'Khối 2 dòng', hint: 'Số tiền / Bằng chữ' },
              ]}
            />
          </section>
        )}
      </div>

      {/* Compact Active Rules Summary Strip */}
      <div className="shrink-0 px-3.5 sm:px-4 py-2 border-t border-white/[0.09] bg-black/25">
        <p className="text-[11px] text-zinc-400 truncate">
          <span className="font-semibold text-zinc-200">Đang bật: </span>
          {summaryParts.join(' · ')}
        </p>
      </div>
    </aside>
  );
}
