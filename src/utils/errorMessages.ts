import type { ApiError } from '../api/client';

/** Çevrimdışı durumu ile sunucu hatasını kullanıcıya ayırt ettiren kısa başlık. */
export function getErrorTitle(error: ApiError): string {
  return error.kind === 'network' ? 'Bağlantı kurulamadı' : 'Sunucu hatası';
}
