import { formatDate, formatNumber, formatPostedAt, formatSalaryRange } from '../formatters';

describe('formatNumber', () => {
  it.each([
    [0, '0'],
    [999, '999'],
    [40000, '40.000'],
    [1250000, '1.250.000'],
  ])('%d değerini %s olarak yazar', (value, expected) => {
    expect(formatNumber(value)).toBe(expected);
  });
});

describe('formatSalaryRange', () => {
  it('aralığı Türkçe biçimde yazar', () => {
    expect(formatSalaryRange({ min: 40000, max: 60000 })).toBe('40.000 - 60.000 TL');
  });

  it('alt ve üst sınır aynıysa tek değer yazar', () => {
    expect(formatSalaryRange({ min: 50000, max: 50000 })).toBe('50.000 TL');
  });

  it('maaş yoksa null döner', () => {
    expect(formatSalaryRange(null)).toBeNull();
  });
});

describe('formatDate', () => {
  it('tarihi Türkçe ay adıyla yazar', () => {
    expect(formatDate('2026-12-23')).toBe('23 Aralık 2026');
  });

  it.each(['', 'yarın', '2026-02-31'])('geçersiz "%s" değerinde boş metin döner', (value) => {
    expect(formatDate(value)).toBe('');
  });
});

describe('formatPostedAt', () => {
  const now = new Date(2026, 11, 27, 0, 30);

  it.each([
    ['2026-12-27', 'Bugün'],
    ['2026-12-26', 'Dün'],
    ['2026-12-21', '6 gün önce'],
    ['2026-12-20', '20 Aralık 2026'],
    ['2026-12-28', '28 Aralık 2026'],
  ])('%s için "%s" yazar', (value, expected) => {
    expect(formatPostedAt(value, now)).toBe(expected);
  });
});
