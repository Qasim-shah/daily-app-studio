function checkDigit(digits) {
  let sum = 0;
  for (let i = digits.length - 1, factor = 3; i >= 0; i--, factor = 4 - factor) sum += Number(digits[i]) * factor;
  return String((10 - (sum % 10)) % 10);
}

export function solve({ values }) {
  const codes = values.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  if (!codes.length || codes.length > 5000) throw new Error('Enter 1 to 5,000 identification numbers.');
  let passed = 0;
  const rows = codes.map(code => {
    if (!/^\d+$/.test(code) || ![8, 12, 13, 14].includes(code.length)) return [code, '', '', 'Unsupported format'];
    const body = code.slice(0, -1);
    const expect = checkDigit(body);
    if (code.at(-1) === expect) {
      passed++;
      return [code, expect, code, 'Pass'];
    }
    return [code, expect, body + expect, 'Check digit differs'];
  });
  return {
    summary: passed + ' of ' + codes.length + ' numbers pass the check digit test.',
    note: 'Checks the final digit using GS1 weighting. Review corrected candidates against your source records.',
    columns: ['Input', 'Expected digit', 'With expected digit', 'Assessment'], rows
  };
}

export const app = {
  slug: 'code-check', title: 'Barcode Digit Check', theme: 'ink', action: 'Verify check digits',
  description: 'Preflight GTIN check digits in a batch of product identifiers before importing a catalog.',
  fields: [{ id: 'values', label: 'Product identifiers', kind: 'area', file: '.txt', help: 'One complete GTIN-8, GTIN-12, GTIN-13, or GTIN-14 per line. Keep leading zeros.' }],
  sample: { values: '4006381333931\n036000291453\n0012345' },
  solve
};
