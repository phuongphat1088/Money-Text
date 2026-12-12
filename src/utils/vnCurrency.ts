export type ThousandUnit = 'nghìn' | 'ngàn';
export type ZeroTenWord = 'lẻ' | 'linh';
export type FourWord = 'bốn' | 'tư' | 'auto';
export type ZeroGroupMode = 'standard' | 'strict';

export type CurrencyCode =
  | 'VND'
  | 'USD'
  | 'EUR'
  | 'JPY'
  | 'CNY'
  | 'GBP'
  | 'AUD'
  | 'KRW'
  | 'custom';

export type VndUnitStyle = 'đồng' | 'Việt Nam đồng';
export type UsdSubUnit = 'cent' | 'xu';

export type DecimalMode =
  | 'ignore'
  | 'read_digits'
  | 'read_unit'
  | 'zero_sub_unit';

export type GroupSeparator = 'none' | 'comma';
export type ClosingWord = 'none' | 'chan' | 'dung';
export type EndPunctuation = 'dot' | 'slash_dot' | 'none';
export type SecurityWrapper =
  | 'none'
  | 'trailing_slashes'
  | 'trailing_dashes'
  | 'wrap_stars'
  | 'wrap_equals';

export type LetterCase = 'sentence' | 'upper' | 'lower' | 'title';
export type OutputTemplate =
  | 'text_only'
  | 'parentheses'
  | 'inline_pair'
  | 'accounting_block';

export type NegativeWord = 'âm' | 'trừ';

export interface CurrencyFormatOptions {
  // 1. Phonetics & Regional
  thousandUnit: ThousandUnit;
  zeroTenWord: ZeroTenWord;
  fourWord: FourWord;
  zeroGroupMode: ZeroGroupMode;

  // 2. Currency & Decimals
  currency: CurrencyCode;
  vndUnitStyle: VndUnitStyle;
  usdSubUnit: UsdSubUnit;
  customMainUnit: string;
  customSubUnit: string;
  decimalMode: DecimalMode;
  negativeWord: NegativeWord;

  // 3. Punctuation & Anti-Tampering
  groupSeparator: GroupSeparator;
  closingWord: ClosingWord;
  endPunctuation: EndPunctuation;
  securityWrapper: SecurityWrapper;

  // 4. Formatting & Templates
  letterCase: LetterCase;
  outputTemplate: OutputTemplate;
}

export interface CurrencyMeta {
  code: CurrencyCode;
  label: string;
  mainUnit: string;
  subUnit: string;
  numericSuffix: string;
}

export const CURRENCY_META: Record<Exclude<CurrencyCode, 'custom'>, CurrencyMeta> = {
  VND: {
    code: 'VND',
    label: 'VND — Đồng Việt Nam',
    mainUnit: 'đồng',
    subUnit: 'xu',
    numericSuffix: 'đồng',
  },
  USD: {
    code: 'USD',
    label: 'USD — Đô la Mỹ',
    mainUnit: 'đô la Mỹ',
    subUnit: 'cent',
    numericSuffix: 'USD',
  },
  EUR: {
    code: 'EUR',
    label: 'EUR — Euro',
    mainUnit: 'euro',
    subUnit: 'cent',
    numericSuffix: 'EUR',
  },
  JPY: {
    code: 'JPY',
    label: 'JPY — Yên Nhật',
    mainUnit: 'yên Nhật',
    subUnit: 'sen',
    numericSuffix: 'JPY',
  },
  CNY: {
    code: 'CNY',
    label: 'CNY — Nhân dân tệ',
    mainUnit: 'nhân dân tệ',
    subUnit: 'xu',
    numericSuffix: 'CNY',
  },
  GBP: {
    code: 'GBP',
    label: 'GBP — Bảng Anh',
    mainUnit: 'bảng Anh',
    subUnit: 'xu',
    numericSuffix: 'GBP',
  },
  AUD: {
    code: 'AUD',
    label: 'AUD — Đô la Úc',
    mainUnit: 'đô la Úc',
    subUnit: 'cent',
    numericSuffix: 'AUD',
  },
  KRW: {
    code: 'KRW',
    label: 'KRW — Won Hàn Quốc',
    mainUnit: 'won Hàn Quốc',
    subUnit: 'jeon',
    numericSuffix: 'KRW',
  },
};

export interface ParsedAmount {
  status: 'ok' | 'empty' | 'invalid';
  isNegative: boolean;
  integerDigits: string;
  fractionalDigits: string;
  detectedFormat: string;
  error?: string;
}

export interface ConversionResult {
  status: 'ok' | 'empty' | 'invalid';
  error?: string;
  isNegative: boolean;
  integerDigits: string;
  fractionalDigits: string;
  formattedNumber: string;
  displayUnit: string;
  /** Core Vietnamese words with punctuation and security wrapper (without template) */
  coreText: string;
  /** Final output after applying outputTemplate */
  outputText: string;
  /** Clean natural Vietnamese phrase suitable for TTS speaking */
  speechText: string;
  /** Human-readable magnitude label (e.g. "Hàng trăm triệu") */
  magnitudeLabel: string;
  detectedFormat: string;
  wasRounded: boolean;
  digitCount: number;
}

const DIGITS = [
  'không',
  'một',
  'hai',
  'ba',
  'bốn',
  'năm',
  'sáu',
  'bảy',
  'tám',
  'chín',
] as const;

export function formatGroupedInteger(digits: string): string {
  const clean = digits.replace(/\D/g, '');
  if (!clean) return '';
  const stripped = clean.replace(/^0+(?=\d)/, '');
  return stripped.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/**
 * Smart regex sanitizer & formatter for numeric money input.
 * Normalizes messy pasted strings (e.g. "1,000,000", "113.33.123.4.4.", "lạ 121231212321 đ")
 * into standard Vietnamese dot-grouped format ("1.000.000"), while preserving valid decimals (",50").
 */
export function normalizeAmountInput(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return '';

  const isNegative =
    /^\(.*\)$/.test(trimmed) ||
    /^(âm|trừ)\s+/i.test(trimmed) ||
    /^[-−]/.test(trimmed);

  // Keep only digits and potential decimal/group separators
  const filtered = trimmed.replace(/[^0-9.,]/g, '');
  if (!filtered) {
    return isNegative ? '-' : '';
  }

  const sign = isNegative ? '-' : '';
  const dotCount = (filtered.match(/\./g) || []).length;
  const commaCount = (filtered.match(/,/g) || []).length;

  let intDigits = '';
  let decDigits: string | null = null;
  let keepTrailingComma = false;

  if (dotCount > 0 && commaCount > 0) {
    const lastDot = filtered.lastIndexOf('.');
    const lastComma = filtered.lastIndexOf(',');
    if (lastComma > lastDot && commaCount === 1) {
      // Vietnamese format with decimal: e.g. "24.104,50" or "24.104,"
      const after = filtered.slice(lastComma + 1).replace(/\D/g, '');
      if (after.length === 0) {
        intDigits = filtered.slice(0, lastComma).replace(/\D/g, '');
        keepTrailingComma = true;
      } else if (after.length <= 2) {
        intDigits = filtered.slice(0, lastComma).replace(/\D/g, '');
        decDigits = after;
      } else {
        intDigits = filtered.replace(/\D/g, '');
      }
    } else if (lastDot > lastComma && dotCount === 1) {
      // International format with decimal: e.g. "1,250,000.50"
      const after = filtered.slice(lastDot + 1).replace(/\D/g, '');
      if (after.length >= 1 && after.length <= 2) {
        intDigits = filtered.slice(0, lastDot).replace(/\D/g, '');
        decDigits = after;
      } else {
        intDigits = filtered.replace(/\D/g, '');
      }
    } else {
      // Ambiguous/malformed mix: strip all separators and group as integer
      intDigits = filtered.replace(/\D/g, '');
    }
  } else if (commaCount === 1 && dotCount === 0) {
    const idx = filtered.indexOf(',');
    const after = filtered.slice(idx + 1).replace(/\D/g, '');
    if (after.length === 0) {
      intDigits = filtered.slice(0, idx).replace(/\D/g, '');
      keepTrailingComma = true;
    } else if (after.length <= 2) {
      // e.g. "1000,50" -> "1.000,50"
      intDigits = filtered.slice(0, idx).replace(/\D/g, '');
      decDigits = after;
    } else {
      // e.g. "1,000" -> thousands separator -> "1.000"
      intDigits = filtered.replace(/\D/g, '');
    }
  } else {
    // Multiple commas ("1,000,000"), dots ("1.000.000", "113.33.123.4.4."), or plain digits
    intDigits = filtered.replace(/\D/g, '');
  }

  if (!intDigits && !decDigits) {
    return isNegative ? '-' : '';
  }

  const groupedInt = formatGroupedInteger(intDigits || '0');
  if (decDigits !== null) {
    return `${sign}${groupedInt},${decDigits}`;
  }
  if (keepTrailingComma) {
    return `${sign}${groupedInt},`;
  }
  return `${sign}${groupedInt}`;
}

export function parseAmountInput(rawInput: string): ParsedAmount {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      status: 'empty',
      isNegative: false,
      integerDigits: '',
      fractionalDigits: '',
      detectedFormat: '',
    };
  }

  let working = trimmed;
  let isNegative = false;

  // Accounting parentheses negative format: (1.000.000)
  if (working.startsWith('(') && working.endsWith(')')) {
    isNegative = true;
    working = working.slice(1, -1).trim();
  }

  // Leading Vietnamese negative words
  if (/^(âm|trừ)\s+/i.test(working)) {
    isNegative = true;
    working = working.replace(/^(âm|trừ)\s+/i, '').trim();
  }

  // Leading sign characters
  if (/^[-−]/.test(working)) {
    isNegative = true;
    working = working.slice(1).trim();
  } else if (working.startsWith('+')) {
    working = working.slice(1).trim();
  }

  // Strip common currency labels/symbols around the number
  working = working
    .replace(/^(vnđ|vnd|usd|eur|jpy|cny|gbp|aud|krw|đ|₫|\$|€|£|¥|₩)\s*/i, '')
    .replace(/\s*(việt nam đồng|vnđ|vnd|usd|eur|jpy|cny|gbp|aud|krw|đồng|đ|₫|\$|€|£|¥|₩)$/i, '')
    .trim();

  // Check if sign appeared after currency prefix, e.g., "$ -500"
  if (/^[-−]/.test(working)) {
    isNegative = true;
    working = working.slice(1).trim();
  }

  const hasSpaceSeparators = /\d\s+\d/.test(working);
  // Remove spaces, thin spaces, non-breaking spaces, underscores
  const compact = working.replace(/[\s\u00A0\u202F_]+/g, '');

  if (!compact || !/^[0-9.,]+$/.test(compact)) {
    return {
      status: 'invalid',
      isNegative: false,
      integerDigits: '',
      fractionalDigits: '',
      detectedFormat: '',
      error: 'Giá trị chứa ký tự không hợp lệ. Vui lòng chỉ nhập chữ số và dấu phân cách (. , khoảng trắng).',
    };
  }

  if (/^[.,]+$/.test(compact) || /[.,]{2,}/.test(compact) || /[.,]$/.test(compact)) {
    return {
      status: 'invalid',
      isNegative: false,
      integerDigits: '',
      fractionalDigits: '',
      detectedFormat: '',
      error: 'Định dạng dấu phân cách chưa đúng. Kiểm tra lại dấu chấm hoặc dấu phẩy.',
    };
  }

  const dots = (compact.match(/\./g) || []).length;
  const commas = (compact.match(/,/g) || []).length;

  let intPart = '';
  let fracPart = '';
  let detectedFormat = hasSpaceSeparators ? 'Khoảng trắng phân cách nghìn' : 'Số nguyên thuần';

  if (dots > 0 && commas > 0) {
    const lastDot = compact.lastIndexOf('.');
    const lastComma = compact.lastIndexOf(',');
    if (lastComma > lastDot) {
      // Vietnamese / European style: 1.250.000,50
      if (commas > 1) {
        return {
          status: 'invalid',
          isNegative: false,
          integerDigits: '',
          fractionalDigits: '',
          detectedFormat: '',
          error: 'Có nhiều hơn một dấu phẩy thập phân.',
        };
      }
      intPart = compact.slice(0, lastComma).replace(/\./g, '');
      fracPart = compact.slice(lastComma + 1);
      detectedFormat = 'Chuẩn VN (chấm nghìn, phẩy thập phân)';
    } else {
      // English / Excel style: 1,250,000.50
      if (dots > 1) {
        return {
          status: 'invalid',
          isNegative: false,
          integerDigits: '',
          fractionalDigits: '',
          detectedFormat: '',
          error: 'Có nhiều hơn một dấu chấm thập phân.',
        };
      }
      intPart = compact.slice(0, lastDot).replace(/,/g, '');
      fracPart = compact.slice(lastDot + 1);
      detectedFormat = 'Chuẩn Quốc tế (phẩy nghìn, chấm thập phân)';
    }
  } else if (dots > 0) {
    if (dots > 1) {
      intPart = compact.replace(/\./g, '');
      detectedFormat = 'Dấu chấm phân cách nghìn';
    } else {
      const [left, right] = compact.split('.');
      // Single dot: 1.000 or 25.500 -> thousands in VN invoice context; 0.125 or 1.50 -> decimal
      const normalizedLeft = left.replace(/^0+/, '') || '0';
      if (right.length === 3 && left.length >= 1 && left.length <= 3 && normalizedLeft !== '0') {
        intPart = left + right;
        detectedFormat = 'Dấu chấm phân cách nghìn';
      } else {
        intPart = left || '0';
        fracPart = right;
        detectedFormat = 'Dấu chấm thập phân';
      }
    }
  } else if (commas > 0) {
    if (commas > 1) {
      intPart = compact.replace(/,/g, '');
      detectedFormat = 'Dấu phẩy phân cách nghìn';
    } else {
      const [left, right] = compact.split(',');
      const normalizedLeft = left.replace(/^0+/, '') || '0';
      if (right.length === 3 && left.length >= 1 && left.length <= 3 && normalizedLeft !== '0') {
        intPart = left + right;
        detectedFormat = 'Dấu phẩy phân cách nghìn';
      } else {
        intPart = left || '0';
        fracPart = right;
        detectedFormat = 'Dấu phẩy thập phân';
      }
    }
  } else {
    intPart = compact;
  }

  // Strip leading zeros on integer part
  const cleanInt = intPart.replace(/^0+/, '') || '0';
  const cleanFrac = fracPart;

  const isZeroValue = cleanInt === '0' && (!cleanFrac || /^0+$/.test(cleanFrac));
  if (isZeroValue) {
    isNegative = false;
  }

  return {
    status: 'ok',
    isNegative,
    integerDigits: cleanInt,
    fractionalDigits: cleanFrac,
    detectedFormat,
  };
}

/**
 * Formats an arbitrary-length numeric string with Vietnamese dot thousands
 * and comma decimal separators (e.g. "125450000" -> "125.450.000").
 */
export function formatNumericDisplay(
  integerDigits: string,
  fractionalDigits: string,
  isNegative: boolean
): string {
  const grouped = integerDigits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const sign = isNegative ? '-' : '';
  if (fractionalDigits && !/^0+$/.test(fractionalDigits)) {
    return `${sign}${grouped},${fractionalDigits}`;
  }
  return `${sign}${grouped}`;
}

/**
 * Reads a 3-digit integer group (001..999) according to Vietnamese phonetic options.
 */
function readThreeDigitGroup(
  h: number,
  t: number,
  u: number,
  isFirstNonZeroGroup: boolean,
  options: Pick<CurrencyFormatOptions, 'zeroTenWord' | 'fourWord' | 'zeroGroupMode'>
): string {
  const parts: string[] = [];

  if (h > 0) {
    parts.push(`${DIGITS[h]} trăm`);
  } else if (!isFirstNonZeroGroup && options.zeroGroupMode === 'strict') {
    parts.push('không trăm');
  }

  if (t === 0) {
    if (u > 0) {
      const needsZeroTen = h > 0 || !isFirstNonZeroGroup;
      if (needsZeroTen) {
        parts.push(options.zeroTenWord);
      }
      if (u === 4 && needsZeroTen && options.fourWord === 'tư') {
        parts.push('tư');
      } else {
        parts.push(DIGITS[u]);
      }
    }
  } else if (t === 1) {
    parts.push('mười');
    if (u === 5) {
      parts.push('lăm');
    } else if (u > 0) {
      parts.push(DIGITS[u]);
    }
  } else {
    parts.push(`${DIGITS[t]} mươi`);
    if (u === 1) {
      parts.push('mốt');
    } else if (u === 4) {
      parts.push(options.fourWord === 'bốn' ? 'bốn' : 'tư');
    } else if (u === 5) {
      parts.push('lăm');
    } else if (u > 0) {
      parts.push(DIGITS[u]);
    }
  }

  return parts.join(' ');
}

/**
 * Reads an arbitrarily large non-negative integer string into Vietnamese words.
 * Uses 9-digit "tỷ" periods so numbers up to nghìn tỷ, triệu tỷ, tỷ tỷ... read
 * naturally without duplicating "tỷ" within the same period.
 */
export function readIntegerToVietnamese(
  integerDigits: string,
  options: Pick<
    CurrencyFormatOptions,
    'thousandUnit' | 'zeroTenWord' | 'fourWord' | 'zeroGroupMode' | 'groupSeparator'
  >
): string {
  const clean = integerDigits.replace(/^0+/, '') || '0';
  if (clean === '0') {
    return 'không';
  }

  // Split right-to-left into 9-digit periods (each period = up to 3 groups of 3 digits)
  const periods: string[] = [];
  for (let i = clean.length; i > 0; i -= 9) {
    const start = Math.max(0, i - 9);
    periods.unshift(clean.slice(start, i));
  }

  const scaleUnits = ['', options.thousandUnit, 'triệu'];
  const outputChunks: string[] = [];
  let hasStarted = false;

  for (let pIdx = 0; pIdx < periods.length; pIdx++) {
    const periodStr = periods[pIdx];
    const billionPower = periods.length - 1 - pIdx; // 0 = base, 1 = tỷ, 2 = tỷ tỷ...

    // Pad to multiple of 3 digits (max 9)
    const paddedLen = Math.ceil(periodStr.length / 3) * 3;
    const padded = periodStr.padStart(paddedLen, '0');
    const groupCount = padded.length / 3;

    const periodChunks: string[] = [];

    for (let gIdx = 0; gIdx < groupCount; gIdx++) {
      const triple = padded.slice(gIdx * 3, gIdx * 3 + 3);
      const h = Number(triple[0]);
      const t = Number(triple[1]);
      const u = Number(triple[2]);

      if (h === 0 && t === 0 && u === 0) {
        continue;
      }

      const unitIdx = groupCount - 1 - gIdx; // 2 = triệu, 1 = nghìn/ngàn, 0 = ''
      const groupText = readThreeDigitGroup(h, t, u, !hasStarted, options);
      hasStarted = true;

      const scaleUnit = scaleUnits[unitIdx];
      const chunkText = scaleUnit ? `${groupText} ${scaleUnit}` : groupText;
      periodChunks.push(chunkText);
    }

    if (periodChunks.length > 0) {
      if (billionPower > 0) {
        const tySuffix = Array(billionPower).fill('tỷ').join(' ');
        outputChunks.push(`${periodChunks.join(' ')} ${tySuffix}`);
      } else {
        outputChunks.push(...periodChunks);
      }
    }
  }

  const separator = options.groupSeparator === 'comma' ? ', ' : ' ';
  return outputChunks.join(separator);
}

/**
 * Reads fractional digits for decimalMode = 'read_digits' (e.g. "25" -> "hai lăm").
 */
function readDecimalDigits(
  frac: string,
  options: Pick<CurrencyFormatOptions, 'fourWord'>
): string {
  if (frac.length === 1) {
    return DIGITS[Number(frac[0])];
  }
  if (frac.length === 2) {
    const t = Number(frac[0]);
    const u = Number(frac[1]);
    if (t === 0) {
      return `không ${DIGITS[u]}`;
    }
    if (t === 1) {
      if (u === 0) return 'mười';
      if (u === 5) return 'mười lăm';
      return `mười ${DIGITS[u]}`;
    }
    if (u === 0) return `${DIGITS[t]} mươi`;
    if (u === 1) return `${DIGITS[t]} mốt`;
    if (u === 4) return `${DIGITS[t]} ${options.fourWord === 'bốn' ? 'bốn' : 'tư'}`;
    if (u === 5) return `${DIGITS[t]} lăm`;
    return `${DIGITS[t]} ${DIGITS[u]}`;
  }
  return frac
    .split('')
    .map((ch) => DIGITS[Number(ch)])
    .join(' ');
}

/**
 * Computes rounded hundredths (0..99) with BigInt carry into integer part.
 */
function computeSubUnits(
  integerDigits: string,
  fractionalDigits: string
): { integerDigits: string; subUnitValue: number; carried: boolean } {
  if (!fractionalDigits || /^0+$/.test(fractionalDigits)) {
    return { integerDigits, subUnitValue: 0, carried: false };
  }

  const padded = fractionalDigits.padEnd(2, '0');
  let sub = Number(padded.slice(0, 2));
  let carried = false;

  if (fractionalDigits.length > 2 && Number(fractionalDigits[2]) >= 5) {
    sub += 1;
  }

  let intBig = BigInt(integerDigits);
  if (sub >= 100) {
    intBig += 1n;
    sub = 0;
    carried = true;
  }

  return {
    integerDigits: intBig.toString(),
    subUnitValue: sub,
    carried,
  };
}

function roundIntegerHalfUp(
  integerDigits: string,
  fractionalDigits: string
): { integerDigits: string; wasRounded: boolean } {
  if (!fractionalDigits || /^0+$/.test(fractionalDigits)) {
    return { integerDigits, wasRounded: false };
  }
  let intBig = BigInt(integerDigits);
  if (Number(fractionalDigits[0]) >= 5) {
    intBig += 1n;
  }
  return { integerDigits: intBig.toString(), wasRounded: true };
}

function resolveCurrencyUnits(options: CurrencyFormatOptions): {
  mainUnit: string;
  subUnit: string;
  numericSuffix: string;
} {
  if (options.currency === 'custom') {
    const main = options.customMainUnit.trim() || 'đơn vị';
    const sub = options.customSubUnit.trim() || 'phần lẻ';
    return { mainUnit: main, subUnit: sub, numericSuffix: main };
  }
  if (options.currency === 'VND') {
    return {
      mainUnit: options.vndUnitStyle,
      subUnit: 'xu',
      numericSuffix: options.vndUnitStyle === 'Việt Nam đồng' ? 'VNĐ' : 'đồng',
    };
  }
  if (options.currency === 'USD') {
    return {
      mainUnit: 'đô la Mỹ',
      subUnit: options.usdSubUnit,
      numericSuffix: 'USD',
    };
  }
  const meta = CURRENCY_META[options.currency];
  return {
    mainUnit: meta.mainUnit,
    subUnit: meta.subUnit,
    numericSuffix: meta.numericSuffix,
  };
}

function applyLetterCase(text: string, letterCase: LetterCase): string {
  if (!text) return text;
  switch (letterCase) {
    case 'upper':
      return text.toLocaleUpperCase('vi-VN');
    case 'lower':
      return text.toLocaleLowerCase('vi-VN');
    case 'title':
      return text
        .split(' ')
        .map((word) => {
          if (!word) return word;
          const [first, ...rest] = Array.from(word);
          return first.toLocaleUpperCase('vi-VN') + rest.join('');
        })
        .join(' ');
    case 'sentence':
    default: {
      const chars = Array.from(text);
      chars[0] = chars[0].toLocaleUpperCase('vi-VN');
      return chars.join('');
    }
  }
}

export function getMagnitudeLabel(integerDigits: string): string {
  const clean = integerDigits.replace(/^0+/, '') || '0';
  if (clean === '0') return 'Giá trị bằng không';
  const len = clean.length;
  if (len <= 3) return 'Hàng trăm';
  if (len <= 6) return 'Hàng nghìn';
  if (len <= 9) return 'Hàng triệu';
  if (len <= 12) return 'Hàng tỷ';
  if (len <= 15) return 'Hàng nghìn tỷ';
  if (len <= 18) return 'Hàng triệu tỷ';
  return 'Siêu lớn (hàng tỷ tỷ+)';
}

export function convertAmountToVietnamese(
  rawInput: string,
  options: CurrencyFormatOptions
): ConversionResult {
  const parsed = parseAmountInput(rawInput);

  if (parsed.status !== 'ok') {
    return {
      status: parsed.status,
      error: parsed.error,
      isNegative: false,
      integerDigits: '',
      fractionalDigits: '',
      formattedNumber: '',
      displayUnit: '',
      coreText: '',
      outputText: '',
      speechText: '',
      magnitudeLabel: '',
      detectedFormat: parsed.detectedFormat,
      wasRounded: false,
      digitCount: 0,
    };
  }

  const { mainUnit, subUnit, numericSuffix } = resolveCurrencyUnits(options);

  let effectiveInt = parsed.integerDigits;
  let effectiveFrac = parsed.fractionalDigits;
  let wasRounded = false;
  let hasSubUnitOrDecimalText = false;
  let phrase = '';

  const hasNonZeroFrac = Boolean(effectiveFrac && !/^0+$/.test(effectiveFrac));

  if (options.decimalMode === 'ignore') {
    const rounded = roundIntegerHalfUp(effectiveInt, effectiveFrac);
    effectiveInt = rounded.integerDigits;
    effectiveFrac = '';
    wasRounded = rounded.wasRounded;
    const intWords = readIntegerToVietnamese(effectiveInt, options);
    phrase = `${intWords} ${mainUnit}`;
  } else if (options.decimalMode === 'read_digits') {
    const intWords = readIntegerToVietnamese(effectiveInt, options);
    if (hasNonZeroFrac) {
      const decWords = readDecimalDigits(effectiveFrac, options);
      phrase = `${intWords} phẩy ${decWords} ${mainUnit}`;
      hasSubUnitOrDecimalText = true;
    } else {
      phrase = `${intWords} ${mainUnit}`;
    }
  } else if (options.decimalMode === 'read_unit' || options.decimalMode === 'zero_sub_unit') {
    const computed = computeSubUnits(effectiveInt, effectiveFrac);
    effectiveInt = computed.integerDigits;
    const intWords = readIntegerToVietnamese(effectiveInt, options);

    if (computed.subUnitValue > 0) {
      const subWords = readThreeDigitGroup(
        0,
        Math.floor(computed.subUnitValue / 10),
        computed.subUnitValue % 10,
        true,
        options
      );
      phrase = `${intWords} ${mainUnit} và ${subWords} ${subUnit}`;
      hasSubUnitOrDecimalText = true;
    } else if (options.decimalMode === 'zero_sub_unit') {
      phrase = `${intWords} ${mainUnit} không ${subUnit}`;
      hasSubUnitOrDecimalText = true;
    } else {
      phrase = `${intWords} ${mainUnit}`;
    }
  }

  const effectiveIntBig = BigInt(effectiveInt);
  const isEffectiveZero = effectiveIntBig === 0n && !hasNonZeroFrac;
  const effectiveNegative = parsed.isNegative && !isEffectiveZero;

  if (effectiveNegative) {
    phrase = `${options.negativeWord} ${phrase}`;
  }

  // Closing word: "chẵn" or "đúng"
  if (options.closingWord === 'chan') {
    if (!hasSubUnitOrDecimalText && effectiveIntBig > 0n && effectiveIntBig % 1000n === 0n) {
      phrase = `${phrase} chẵn`;
    }
  } else if (options.closingWord === 'dung') {
    if (!isEffectiveZero) {
      phrase = `${phrase} đúng`;
    }
  }

  // Clean speech text before visual wrappers/punctuation
  const speechText = applyLetterCase(phrase, 'sentence');

  // Apply letter case
  const casedPhrase = applyLetterCase(phrase, options.letterCase);

  // End punctuation
  const punct =
    options.endPunctuation === 'dot'
      ? '.'
      : options.endPunctuation === 'slash_dot'
      ? './.'
      : '';

  const punctuated = `${casedPhrase}${punct}`;

  // Security wrapper
  let coreText = punctuated;
  switch (options.securityWrapper) {
    case 'trailing_slashes':
      coreText = `${punctuated} ///////`;
      break;
    case 'trailing_dashes':
      coreText = `${punctuated} -------`;
      break;
    case 'wrap_stars':
      coreText = `*** ${punctuated} ***`;
      break;
    case 'wrap_equals':
      coreText = `=== ${punctuated} ===`;
      break;
    case 'none':
    default:
      coreText = punctuated;
      break;
  }

  const displayFracForNumber =
    options.decimalMode === 'ignore' ? '' : parsed.fractionalDigits;
  const formattedNumber = formatNumericDisplay(
    effectiveInt,
    displayFracForNumber,
    effectiveNegative
  );

  // Output template
  const labelPrefix = options.letterCase === 'upper' ? 'BẰNG CHỮ' : 'Bằng chữ';
  let outputText = coreText;

  switch (options.outputTemplate) {
    case 'parentheses':
      outputText = `(${labelPrefix}: ${coreText})`;
      break;
    case 'inline_pair':
      outputText = `${formattedNumber} ${numericSuffix} (${labelPrefix}: ${coreText})`;
      break;
    case 'accounting_block':
      outputText = `Số tiền: ${formattedNumber} ${numericSuffix}\n${labelPrefix}: ${coreText}`;
      break;
    case 'text_only':
    default:
      outputText = coreText;
      break;
  }

  return {
    status: 'ok',
    isNegative: effectiveNegative,
    integerDigits: effectiveInt,
    fractionalDigits: displayFracForNumber,
    formattedNumber,
    displayUnit: numericSuffix,
    coreText,
    outputText,
    speechText,
    magnitudeLabel: getMagnitudeLabel(effectiveInt),
    detectedFormat: parsed.detectedFormat,
    wasRounded,
    digitCount: effectiveInt.length,
  };
}

export interface BatchRow {
  lineNumber: number;
  rawInput: string;
  result: ConversionResult;
}

export function convertBatchAmounts(
  rawText: string,
  options: CurrencyFormatOptions
): BatchRow[] {
  const lines = rawText.split(/\r?\n/);
  const rows: BatchRow[] = [];

  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    rows.push({
      lineNumber: idx + 1,
      rawInput: trimmed,
      result: convertAmountToVietnamese(trimmed, options),
    });
  });

  return rows;
}
