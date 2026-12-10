import test from 'node:test';
import assert from 'node:assert/strict';
import {
  convertAmountToVietnamese,
  convertBatchAmounts,
  parseAmountInput,
  type CurrencyFormatOptions,
} from './vnCurrency';
import { DEFAULT_FORMAT_OPTIONS, FORMAT_PRESETS } from './presets';

function makeOpts(overrides: Partial<CurrencyFormatOptions> = {}): CurrencyFormatOptions {
  return {
    ...DEFAULT_FORMAT_OPTIONS,
    closingWord: 'none',
    endPunctuation: 'none',
    ...overrides,
  };
}

test('smart input parser normalizes dots, commas, spaces, currency text, and negatives', () => {
  assert.deepEqual(
    {
      int: parseAmountInput('1.000.000').integerDigits,
      frac: parseAmountInput('1.000.000').fractionalDigits,
    },
    { int: '1000000', frac: '' }
  );

  assert.deepEqual(
    {
      int: parseAmountInput('1,000,000').integerDigits,
      frac: parseAmountInput('1,000,000').fractionalDigits,
    },
    { int: '1000000', frac: '' }
  );

  assert.deepEqual(
    {
      int: parseAmountInput('1 000 000').integerDigits,
      frac: parseAmountInput('1 000 000').fractionalDigits,
    },
    { int: '1000000', frac: '' }
  );

  const vnDec = parseAmountInput('1.250.000,50 đ');
  assert.equal(vnDec.status, 'ok');
  assert.equal(vnDec.integerDigits, '1250000');
  assert.equal(vnDec.fractionalDigits, '50');

  const enDec = parseAmountInput('$1,250,000.25');
  assert.equal(enDec.status, 'ok');
  assert.equal(enDec.integerDigits, '1250000');
  assert.equal(enDec.fractionalDigits, '25');

  const accountingNeg = parseAmountInput('(15.750.000)');
  assert.equal(accountingNeg.status, 'ok');
  assert.equal(accountingNeg.isNegative, true);
  assert.equal(accountingNeg.integerDigits, '15750000');

  assert.equal(parseAmountInput('abc123').status, 'invalid');
  assert.equal(parseAmountInput('   ').status, 'empty');
});

test('Group 1: Phonetics & Regional (nghìn/ngàn, lẻ/linh, bốn/tư/auto, standard/strict)', () => {
  assert.equal(
    convertAmountToVietnamese('5.000', makeOpts({ thousandUnit: 'nghìn' })).outputText,
    'Năm nghìn đồng'
  );
  assert.equal(
    convertAmountToVietnamese('5.000', makeOpts({ thousandUnit: 'ngàn' })).outputText,
    'Năm ngàn đồng'
  );

  assert.equal(
    convertAmountToVietnamese('105', makeOpts({ zeroTenWord: 'lẻ' })).outputText,
    'Một trăm lẻ năm đồng'
  );
  assert.equal(
    convertAmountToVietnamese('105', makeOpts({ zeroTenWord: 'linh' })).outputText,
    'Một trăm linh năm đồng'
  );

  // fourWord: bốn vs tư vs auto
  assert.equal(
    convertAmountToVietnamese('24', makeOpts({ fourWord: 'bốn' })).outputText,
    'Hai mươi bốn đồng'
  );
  assert.equal(
    convertAmountToVietnamese('24', makeOpts({ fourWord: 'tư' })).outputText,
    'Hai mươi tư đồng'
  );
  assert.equal(
    convertAmountToVietnamese('24', makeOpts({ fourWord: 'auto' })).outputText,
    'Hai mươi tư đồng'
  );
  assert.equal(
    convertAmountToVietnamese('104', makeOpts({ fourWord: 'auto', zeroTenWord: 'lẻ' })).outputText,
    'Một trăm lẻ bốn đồng'
  );
  assert.equal(
    convertAmountToVietnamese('104', makeOpts({ fourWord: 'tư', zeroTenWord: 'lẻ' })).outputText,
    'Một trăm lẻ tư đồng'
  );
  assert.equal(
    convertAmountToVietnamese('14', makeOpts({ fourWord: 'auto' })).outputText,
    'Mười bốn đồng'
  );

  // zeroGroupMode: standard vs strict on 1.000.005
  assert.equal(
    convertAmountToVietnamese('1.000.005', makeOpts({ zeroGroupMode: 'standard', zeroTenWord: 'lẻ' })).outputText,
    'Một triệu lẻ năm đồng'
  );
  assert.equal(
    convertAmountToVietnamese('1.000.005', makeOpts({ zeroGroupMode: 'strict', zeroTenWord: 'lẻ' })).outputText,
    'Một triệu không trăm lẻ năm đồng'
  );
  assert.equal(
    convertAmountToVietnamese('1.000.050', makeOpts({ zeroGroupMode: 'strict' })).outputText,
    'Một triệu không trăm năm mươi đồng'
  );
  assert.equal(
    convertAmountToVietnamese('1.000.050', makeOpts({ zeroGroupMode: 'standard' })).outputText,
    'Một triệu năm mươi đồng'
  );
});

test('Group 2: Currency & Decimals (VND/USD/custom, ignore/read_digits/read_unit/zero_sub_unit)', () => {
  assert.equal(
    convertAmountToVietnamese('100000', makeOpts({ currency: 'VND', vndUnitStyle: 'Việt Nam đồng' })).outputText,
    'Một trăm nghìn Việt Nam đồng'
  );

  assert.equal(
    convertAmountToVietnamese(
      '100,25',
      makeOpts({ decimalMode: 'read_digits' })
    ).outputText,
    'Một trăm phẩy hai lăm đồng'
  );

  assert.equal(
    convertAmountToVietnamese(
      '100,50',
      makeOpts({ decimalMode: 'read_unit' })
    ).outputText,
    'Một trăm đồng và năm mươi xu'
  );

  assert.equal(
    convertAmountToVietnamese(
      '100,50',
      makeOpts({ currency: 'USD', usdSubUnit: 'cent', decimalMode: 'read_unit' })
    ).outputText,
    'Một trăm đô la Mỹ và năm mươi cent'
  );

  assert.equal(
    convertAmountToVietnamese(
      '100',
      makeOpts({ decimalMode: 'zero_sub_unit' })
    ).outputText,
    'Một trăm đồng không xu'
  );

  assert.equal(
    convertAmountToVietnamese(
      '250',
      makeOpts({ currency: 'custom', customMainUnit: 'mét vuông' })
    ).outputText,
    'Hai trăm năm mươi mét vuông'
  );

  // Half-up rounding when ignore is active
  const rounded = convertAmountToVietnamese('100,60', makeOpts({ decimalMode: 'ignore' }));
  assert.equal(rounded.outputText, 'Một trăm lẻ một đồng');
  assert.equal(rounded.wasRounded, true);
});

test('Group 3: Punctuation & Anti-Tampering (comma separator, chẵn/đúng, dot/slash_dot, security wrappers)', () => {
  assert.equal(
    convertAmountToVietnamese(
      '1.200.500.000',
      makeOpts({ groupSeparator: 'comma' })
    ).outputText,
    'Một tỷ, hai trăm triệu, năm trăm nghìn đồng'
  );

  // chẵn only when multiple of 1,000
  assert.equal(
    convertAmountToVietnamese('100.000.000', makeOpts({ closingWord: 'chan' })).outputText,
    'Một trăm triệu đồng chẵn'
  );
  assert.equal(
    convertAmountToVietnamese('100.000.500', makeOpts({ closingWord: 'chan' })).outputText,
    'Một trăm triệu năm trăm đồng'
  );

  assert.equal(
    convertAmountToVietnamese('500.500', makeOpts({ closingWord: 'dung' })).outputText,
    'Năm trăm nghìn năm trăm đồng đúng'
  );

  assert.equal(
    convertAmountToVietnamese('1.000', makeOpts({ endPunctuation: 'dot' })).outputText,
    'Một nghìn đồng.'
  );
  assert.equal(
    convertAmountToVietnamese('1.000', makeOpts({ endPunctuation: 'slash_dot' })).outputText,
    'Một nghìn đồng./.'
  );

  assert.equal(
    convertAmountToVietnamese('1.000', makeOpts({ endPunctuation: 'dot', securityWrapper: 'trailing_slashes' })).outputText,
    'Một nghìn đồng. ///////'
  );
  assert.equal(
    convertAmountToVietnamese('1.000', makeOpts({ endPunctuation: 'dot', securityWrapper: 'trailing_dashes' })).outputText,
    'Một nghìn đồng. -------'
  );
  assert.equal(
    convertAmountToVietnamese('1.000', makeOpts({ securityWrapper: 'wrap_stars' })).outputText,
    '*** Một nghìn đồng ***'
  );
  assert.equal(
    convertAmountToVietnamese('1.000', makeOpts({ securityWrapper: 'wrap_equals' })).outputText,
    '=== Một nghìn đồng ==='
  );
});

test('Group 4: Letter case & Output templates', () => {
  assert.equal(
    convertAmountToVietnamese('100.000.000', makeOpts({ letterCase: 'upper' })).outputText,
    'MỘT TRĂM TRIỆU ĐỒNG'
  );
  assert.equal(
    convertAmountToVietnamese('100.000.000', makeOpts({ letterCase: 'lower' })).outputText,
    'một trăm triệu đồng'
  );
  assert.equal(
    convertAmountToVietnamese('100.000.000', makeOpts({ letterCase: 'title' })).outputText,
    'Một Trăm Triệu Đồng'
  );

  assert.equal(
    convertAmountToVietnamese(
      '100.000.000',
      makeOpts({ closingWord: 'chan', endPunctuation: 'dot', outputTemplate: 'parentheses' })
    ).outputText,
    '(Bằng chữ: Một trăm triệu đồng chẵn.)'
  );

  assert.equal(
    convertAmountToVietnamese(
      '100.000.000',
      makeOpts({ closingWord: 'chan', endPunctuation: 'dot', outputTemplate: 'inline_pair' })
    ).outputText,
    '100.000.000 đồng (Bằng chữ: Một trăm triệu đồng chẵn.)'
  );

  assert.equal(
    convertAmountToVietnamese(
      '100.000.000',
      makeOpts({ closingWord: 'chan', endPunctuation: 'dot', outputTemplate: 'accounting_block' })
    ).outputText,
    'Số tiền: 100.000.000 đồng\nBằng chữ: Một trăm triệu đồng chẵn.'
  );
});

test('Group 5: Super large numbers (BigInt-safe), negatives, zero, presets, and batch', () => {
  // 1.002.000.000.000 (no duplicated "tỷ")
  assert.equal(
    convertAmountToVietnamese(
      '1.002.000.000.000',
      makeOpts({ zeroGroupMode: 'strict', zeroTenWord: 'lẻ' })
    ).outputText,
    'Một nghìn không trăm lẻ hai tỷ đồng'
  );

  // Cohesive billion clause with comma separator
  assert.equal(
    convertAmountToVietnamese(
      '1.250.500.750.000',
      makeOpts({ thousandUnit: 'ngàn', groupSeparator: 'comma' })
    ).outputText,
    'Một ngàn hai trăm năm mươi tỷ, năm trăm triệu, bảy trăm năm mươi ngàn đồng'
  );

  // 1.500.000.000.000.000 (1,5 triệu tỷ — beyond Number.MAX_SAFE_INTEGER precision if not string/BigInt)
  assert.equal(
    convertAmountToVietnamese(
      '1.500.000.000.000.001',
      makeOpts({ zeroGroupMode: 'standard', zeroTenWord: 'lẻ' })
    ).outputText,
    'Một triệu năm trăm nghìn tỷ lẻ một đồng'
  );

  // Negatives: Âm vs Trừ
  assert.equal(
    convertAmountToVietnamese('-15.500.000', makeOpts({ negativeWord: 'âm' })).outputText,
    'Âm mười lăm triệu năm trăm nghìn đồng'
  );
  assert.equal(
    convertAmountToVietnamese('-15.500.000', makeOpts({ negativeWord: 'trừ' })).outputText,
    'Trừ mười lăm triệu năm trăm nghìn đồng'
  );

  // Zero
  assert.equal(convertAmountToVietnamese('0', makeOpts()).outputText, 'Không đồng');
  assert.equal(convertAmountToVietnamese('-0', makeOpts()).outputText, 'Không đồng');

  // Presets check: Bank check preset
  const bankPreset = FORMAT_PRESETS.find((p) => p.id === 'bank_check')!;
  const bankResult = convertAmountToVietnamese('1.000.005', {
    ...DEFAULT_FORMAT_OPTIONS,
    ...bankPreset.options,
  });
  assert.equal(bankResult.outputText, '*** MỘT TRIỆU KHÔNG TRĂM LINH NĂM ĐỒNG. ***');

  // Batch conversion
  const batch = convertBatchAmounts('1.000.000\n\n2.500.000\nabc', makeOpts());
  assert.equal(batch.length, 3);
  assert.equal(batch[0].result.outputText, 'Một triệu đồng');
  assert.equal(batch[1].result.outputText, 'Hai triệu năm trăm nghìn đồng');
  assert.equal(batch[2].result.status, 'invalid');
});
