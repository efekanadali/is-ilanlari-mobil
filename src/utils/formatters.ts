import type { SalaryRange } from '../types/job';

const MONTHS = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
] as const;

const DAY_IN_MS = 24 * 60 * 60 * 1000;

/** 40000 → "40.000". Cihazın Intl desteğine bağlı kalmamak için elle gruplanır. */
export function formatNumber(value: number): string {
  return String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** { min: 40000, max: 60000 } → "40.000 - 60.000 TL". Maaş yoksa null döner ve gösterilmez. */
export function formatSalaryRange(range: SalaryRange | null): string | null {
  if (!range) return null;
  if (range.min === range.max) return `${formatNumber(range.min)} TL`;
  return `${formatNumber(range.min)} - ${formatNumber(range.max)} TL`;
}

/**
 * "YYYY-MM-DD" değerini yerel takvim günü olarak okur. `new Date('2026-12-23')` UTC kabul
 * edildiği için batı saat dilimlerinde bir gün geriye kayardı.
 */
function parseDate(value: string): Date | null {
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (dateOnly) {
    const [year, month, day] = dateOnly.slice(1).map(Number);
    const date = new Date(year, month - 1, day);
    return date.getMonth() === month - 1 && date.getDate() === day ? date : null;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** "2026-12-23" → "23 Aralık 2026". Geçersiz tarihte boş metin döner. */
export function formatDate(value: string): string {
  const date = parseDate(value);
  if (!date) return '';
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

/** Son bir hafta için "Bugün", "Dün", "3 gün önce"; diğerleri için tam tarih. */
export function formatPostedAt(value: string, now: Date = new Date()): string {
  const date = parseDate(value);
  if (!date) return '';

  // Gün farkı UTC gün sınırlarıyla hesaplanır; böylece yaz saati geçişleri sonucu bozmaz.
  const days =
    (Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) -
      Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())) /
    DAY_IN_MS;

  if (days === 0) return 'Bugün';
  if (days === 1) return 'Dün';
  if (days > 1 && days < 7) return `${days} gün önce`;
  return formatDate(value);
}
