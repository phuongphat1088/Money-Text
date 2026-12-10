import type { CurrencyFormatOptions } from './vnCurrency';

export type PresetId =
  | 'contract_admin'
  | 'e_invoice'
  | 'bank_check'
  | 'southern_business';

export interface FormatPreset {
  id: PresetId;
  name: string;
  shortDesc: string;
  options: Partial<CurrencyFormatOptions>;
}

export const DEFAULT_FORMAT_OPTIONS: CurrencyFormatOptions = {
  thousandUnit: 'nghìn',
  zeroTenWord: 'lẻ',
  fourWord: 'bốn',
  zeroGroupMode: 'strict',

  currency: 'VND',
  vndUnitStyle: 'đồng',
  usdSubUnit: 'cent',
  customMainUnit: 'cổ phần',
  customSubUnit: 'phần lẻ',
  decimalMode: 'ignore',
  negativeWord: 'âm',

  groupSeparator: 'none',
  closingWord: 'chan',
  endPunctuation: 'slash_dot',
  securityWrapper: 'none',

  letterCase: 'sentence',
  outputTemplate: 'text_only',
};

export const FORMAT_PRESETS: FormatPreset[] = [
  {
    id: 'contract_admin',
    name: 'Hợp đồng / Hành chính',
    shortDesc: 'Viết liền · nghìn · lẻ · chẵn · ./.',
    options: {
      thousandUnit: 'nghìn',
      zeroTenWord: 'lẻ',
      fourWord: 'bốn',
      zeroGroupMode: 'strict',
      currency: 'VND',
      vndUnitStyle: 'đồng',
      decimalMode: 'ignore',
      groupSeparator: 'none',
      closingWord: 'chan',
      endPunctuation: 'slash_dot',
      securityWrapper: 'none',
      letterCase: 'sentence',
      outputTemplate: 'text_only',
    },
  },
  {
    id: 'e_invoice',
    name: 'Hóa đơn điện tử',
    shortDesc: 'Viết liền · không từ đệm · kết thúc dấu chấm',
    options: {
      thousandUnit: 'nghìn',
      zeroTenWord: 'lẻ',
      fourWord: 'bốn',
      zeroGroupMode: 'strict',
      currency: 'VND',
      vndUnitStyle: 'đồng',
      decimalMode: 'ignore',
      groupSeparator: 'none',
      closingWord: 'none',
      endPunctuation: 'dot',
      securityWrapper: 'none',
      letterCase: 'sentence',
      outputTemplate: 'text_only',
    },
  },
  {
    id: 'bank_check',
    name: 'Chứng từ ngân hàng / Séc',
    shortDesc: 'IN HOA · rõ không trăm · khóa ***',
    options: {
      thousandUnit: 'nghìn',
      zeroTenWord: 'linh',
      fourWord: 'bốn',
      zeroGroupMode: 'strict',
      currency: 'VND',
      vndUnitStyle: 'đồng',
      decimalMode: 'ignore',
      groupSeparator: 'none',
      closingWord: 'chan',
      endPunctuation: 'dot',
      securityWrapper: 'wrap_stars',
      letterCase: 'upper',
      outputTemplate: 'text_only',
    },
  },
  {
    id: 'southern_business',
    name: 'Doanh nghiệp miền Nam',
    shortDesc: 'ngàn · lẻ · ngắt dấu phẩy từng lớp',
    options: {
      thousandUnit: 'ngàn',
      zeroTenWord: 'lẻ',
      fourWord: 'auto',
      zeroGroupMode: 'standard',
      currency: 'VND',
      vndUnitStyle: 'đồng',
      decimalMode: 'ignore',
      groupSeparator: 'comma',
      closingWord: 'chan',
      endPunctuation: 'dot',
      securityWrapper: 'none',
      letterCase: 'sentence',
      outputTemplate: 'text_only',
    },
  },
];

export const QUICK_TEST_SAMPLES = [
  { label: '125.450.000', value: '125.450.000', note: 'Hóa đơn chuẩn' },
  { label: '1.000.005', value: '1.000.005', note: 'Lớp 000 ở giữa' },
  { label: '1.250.500.750.000', value: '1.250.500.750.000', note: 'Hàng nghìn tỷ' },
  { label: '24.104,50', value: '24.104,50', note: 'Số 4 & thập phân' },
  { label: '-15.750.000', value: '-15.750.000', note: 'Công nợ âm' },
];

export function detectMatchingPreset(
  options: CurrencyFormatOptions
): PresetId | null {
  for (const preset of FORMAT_PRESETS) {
    const entries = Object.entries(preset.options) as Array<
      [keyof CurrencyFormatOptions, CurrencyFormatOptions[keyof CurrencyFormatOptions]]
    >;
    const allMatch = entries.every(([key, val]) => options[key] === val);
    if (allMatch) {
      return preset.id;
    }
  }
  return null;
}
